import { motion } from 'framer-motion'
import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { naturalSortRoomNumber } from '../lib/constants'
import DatePickerField from './ui/datepicker'
import Card, { CardContent } from './ui/card'
import PageHeader from './ui/page-header'
import EmptyState from './ui/empty-state'
import Badge from './ui/badge'
import InvoicePreview from './InvoicePreview'
import ReceiptPreview from './ReceiptPreview'
import ReloadButton from './ui/reload-button'
import Button from './ui/button'
import Modal from './ui/modal'
import PreviewWrapper from './ui/preview-wrapper'
import EditableBillPreview from './EditableBillPreview'
import Select from './ui/select'
import { getCurrentMonth } from '../lib/api'

function getRefYm(inv, room) {
  if (!inv?.month) return ''
  const isDaily = room?.rentalType === 'daily' || room?.rentalType === 'รายวัน'
  if (isDaily) {
    const checkOut = inv.moveOutDate || ''
    if (checkOut) return checkOut.slice(0, 7).replace('-', '')
  }
  return inv.month.replace('-', '')
}

function isNearMonthEnd(dateStr) {
  if (!dateStr) return false
  const d = new Date(dateStr)
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return d.getDate() >= lastDay - 2
}

function getSortPrefix(inv, room) {
  const isDaily = room?.rentalType === 'daily' || room?.rentalType === 'รายวัน'
  if (!isDaily) return '2'
  return isNearMonthEnd(inv.moveOutDate) ? '3' : '1'
}

function formatDocNumber(inv, room, docType, runningNum) {
  if (!inv.month) return '—'
  const roomRef = room?.roomCode || inv.room || '—'
  const prefix = docType === 'receipt' ? 'REC' : 'INV'
  const refYm = getRefYm(inv, room)
  const running = String(runningNum || 1).padStart(3, '0')
  return `${prefix}-${roomRef}-${refYm}-${running}`
}

const DOC_TABS = [
  { key: 'invoice', icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>, title: 'ใบแจ้งหนี้', desc: 'ออกใบแจ้งหนี้ให้ผู้พัก',
    active: 'border-lime-500 bg-lime-50 shadow-lime-100', iconActive: 'bg-lime-500 text-white', textActive: 'text-lime-700' },
  { key: 'receipt', icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>, title: 'ใบเสร็จรับเงิน', desc: 'ออกใบเสร็จเมื่อชำระแล้ว',
    active: 'border-emerald-500 bg-emerald-50 shadow-emerald-100', iconActive: 'bg-emerald-500 text-white', textActive: 'text-emerald-700' },
]

const RENTAL_TABS = [
  { key: 'monthly', label: 'รายเดือน' },
  { key: 'daily', label: 'รายวัน' },
]

const StatusBadge = ({ paid, onClick }) => {
  const cls = paid ? 'bg-green-50 text-green-600 border-green-100' : 'bg-amber-50 text-amber-600 border-amber-100'
  const label = paid ? 'ชำระแล้ว' : 'รอชำระ'
  if (onClick) {
    return (
      <button onClick={onClick}
        className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-medium border whitespace-nowrap cursor-pointer hover:opacity-80 transition-opacity ${cls}`}>
        {label}
      </button>
    )
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-medium border whitespace-nowrap ${cls}`}>{label}</span>
  )
}

const formatTHDate = (dateStr) =>
  dateStr ? new Date(dateStr).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
const formatTHDateShort = (dateStr) => {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return `${d.getDate()} ${d.toLocaleDateString('th-TH', { month: 'short' })} ${(d.getFullYear() + 543).toString().slice(-2)}`
}

const BulkActions = ({ onLine, onSave, disabledLine, disabledSave, loading, className }) => (
  <div className={'flex gap-2 w-full sm:w-auto ' + className}>
    {onLine && (
      <Button size="sm" onClick={onLine} disabled={disabledLine} className="gap-1.5 bg-lime-500 hover:bg-lime-600 text-white flex-1">
        ส่ง LINE
      </Button>
    )}
    <Button size="sm" onClick={onSave} disabled={disabledSave} className="bg-lime-500 hover:bg-lime-600 text-white gap-1.5 flex-1">
      ชำระทั้งหมด
    </Button>
  </div>
)

const DAILY_HEADERS = ['ห้อง', 'ผู้พัก', 'เลขที่เอกสาร', 'ประเภทผู้พัก', 'วันเช็คอิน', 'วันเช็คเอาท์', 'จำนวนคืน', 'ยอดรวม', 'สถานะ', 'จัดการ']
const MONTHLY_HEADERS = ['ห้อง', 'ผู้พัก', 'เลขที่เอกสาร', 'ค่าเช่า', 'ค่าไฟ', 'ค่าน้ำ', 'ยอดรวม', 'สถานะ', 'จัดการ']

export default function Billing() {
  const navigate = useNavigate()
  const { rooms, invoices, invMonth, setInvMonth, calcInv, saveInvoice, downloadPdf, sendPdfToLine, setViewInv, setModal, fetchAll, toast, residents, settings } = useApp()
  const [activeTab, setActiveTab] = useState('invoice')
  const [rentalTab, setRentalTab] = useState('monthly')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [bulkProcessing, setBulkProcessing] = useState(false)
  const [savingIds, setSavingIds] = useState(new Set())
  const [confirmAction, setConfirmAction] = useState(null)
  const [cancelPaymentTarget, setCancelPaymentTarget] = useState(null)
  const [sendingInv, setSendingInv] = useState(null)
  const [createBillStep, setCreateBillStep] = useState(null)
  const [createBillType, setCreateBillType] = useState('invoice')
  const [editableBillFields, setEditableBillFields] = useState({
    docNumber: '',
    date: '',
    tenant: '',
    room: '',
    month: getCurrentMonth(),
  })
  const [selectedResidentId, setSelectedResidentId] = useState('')
  const [isDailyResident, setIsDailyResident] = useState(false)
  const [editableBillItems, setEditableBillItems] = useState([])
  const [savingBill, setSavingBill] = useState(false)

  const period = invMonth

  const handleReload = async () => {
    await fetchAll()
  }

  const invDate = useMemo(() => {
    if (!invMonth) return null
    const [y, m] = invMonth.split('-').map(Number)
    return new Date(y, m - 1, 1)
  }, [invMonth])

  const handleMonthChange = (date) => {
    if (date) {
      setInvMonth(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
    }
  }

  const hasDailyCheckinsInMonth = useMemo(() => {
    if (rentalTab !== 'daily' || !invMonth) return true
    const [y, m] = invMonth.split('-').map(Number)
    const monthStart = new Date(y, m - 1, 1)
    const monthEnd = new Date(y, m, 0, 23, 59, 59)
    return rooms.some(r => {
      const isDaily = r.rentalType === 'daily' || r.rentalType === 'รายวัน'
      if (!isDaily || !r.residentId) return false
      const res = residents.find(res => res.id === r.residentId)
      if (!res || !res.moveInDate) return false
      const inDate = new Date(res.moveInDate)
      const outDate = res.moveOutDate ? new Date(res.moveOutDate) : null
      return inDate <= monthEnd && (!outDate || outDate >= monthStart)
    })
  }, [rentalTab, invMonth, rooms, residents])

  const handleView = (inv, docNumber) => {
    setViewInv({ ...inv, docNumber, _isDaily: rentalTab === 'daily' })
    setModal(activeTab === 'invoice' ? 'invoice' : 'receipt')
  }

  const displayRooms = useMemo(() => {
    const p = period
    const savedInvoices = invoices.filter(x => x.month && x.month.startsWith(p))
    const savedRoomIds = new Set(savedInvoices.map(x => x.roomId))

    const allRooms = rooms.filter(r => {
      const hasResident = r.residentId || r.tenantName
      const hasSavedInvoice = savedRoomIds.has(r.id)
      const isRightType = rentalTab === 'daily'
        ? (r.rentalType === 'daily' || r.rentalType === 'รายวัน')
        : (r.rentalType !== 'daily' && r.rentalType !== 'รายวัน')
      return (hasResident || hasSavedInvoice) && isRightType
    })
    allRooms.sort(naturalSortRoomNumber)
    return allRooms
  }, [rooms, invoices, invMonth, rentalTab])

  const allEntries = useMemo(() => {
    const entries = []
    for (const x of invoices) {
      if (!x.month) continue
      const rx = rooms.find(rm => rm.id === x.roomId)
      if (rx) entries.push({ refYm: getRefYm(x, rx), sortKey: '0|' + (x.id || ''), type: 'saved', savedId: x.id })
    }
    const active = rooms.filter(r => r.residentId || r.tenantName)
    for (const r of active) {
      const inv = calcInv(r, invMonth)
      if (inv._saved && inv._id) continue
      const prefix = getSortPrefix(inv, r)
      entries.push({
        refYm: getRefYm(inv, r),
        sortKey: prefix + '|' + (r.roomNumber || r.number || ''),
        type: 'unsaved', roomId: r.id,
      })
    }
    entries.sort((a, b) => {
      if (a.refYm !== b.refYm) return a.refYm.localeCompare(b.refYm)
      return a.sortKey.localeCompare(b.sortKey)
    })
    return entries
  }, [rooms, invoices, invMonth, calcInv])

  const roomInvoices = useMemo(() => {
    const raw = displayRooms.map(r => ({ room: r, inv: calcInv(r, period) }))

    const savedPos = {}
    const unsavedPos = {}
    allEntries.forEach((e, pos) => {
      if (e.type === 'saved') savedPos[e.savedId] = pos + 1
      else unsavedPos[e.roomId] = pos + 1
    })

    return raw.map((item, i) => {
      let runningNum
      if (item.inv._saved && item.inv._id) {
        runningNum = savedPos[item.inv._id] || 1
      } else {
        runningNum = unsavedPos[item.room.id] || (allEntries.length + 1)
      }
      const docNumber = formatDocNumber(item.inv, item.room, activeTab, runningNum)
      return { room: item.room, inv: item.inv, docNumber }
    })
  }, [displayRooms, allEntries, period, calcInv, activeTab])

  const residentById = useMemo(() => {
    const map = {}
    for (const r of residents) map[r.id] = r
    return map
  }, [residents])

  const toggleSelectAll = () => {
    if (selectedIds.size === displayRooms.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(displayRooms.map(r => r.id)))
    }
  }

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleBulkSave = async () => {
    if (selectedIds.size === 0) {
      toast('กรุณาเลือกห้องอย่างน้อย 1 ห้อง', true)
      return
    }

    setSavingIds(new Set(selectedIds))
    let successCount = 0
    let failCount = 0

    for (const roomId of selectedIds) {
      const room = displayRooms.find(r => r.id === roomId)
      if (!room) continue

      const inv = calcInv(room, period)
      if (inv.paid) {
        successCount++
        continue
      }

      try {
        if (inv._saved) {
          await fetch('/api/invoices', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: inv._id, paid: true }),
          })
        } else {
          await saveInvoice(room, inv, true)
        }
        successCount++
      } catch (e) {
        toast(`ชำระห้อง ${inv.room} ไม่สำเร็จ: ${e.message}`, true)
        failCount++
      }
    }

    setSavingIds(new Set())
    if (failCount === 0) {
      toast(`ชำระสำเร็จ ${successCount} ห้อง`)
    } else {
      toast(`ชำระสำเร็จ ${successCount} ห้อง, ล้มเหลว ${failCount} ห้อง`, true)
    }
  }

  const handleBulkLine = async () => {
    if (selectedIds.size === 0) {
      toast('กรุณาเลือกห้องอย่างน้อย 1 ห้อง', true)
      return
    }

    setBulkProcessing(true)
    let successCount = 0
    let failCount = 0

    for (const roomId of selectedIds) {
      const room = displayRooms.find(r => r.id === roomId)
      if (!room) continue

      const ri = roomInvoices.find(x => x.room.id === roomId)
      if (!ri) continue
      const { inv, docNumber } = ri

      if (!inv._saved || activeTab === 'receipt') {
        try {
          await saveInvoice(room, inv, activeTab === 'receipt')
        } catch (e) {
          toast(`บันทึกห้อง ${inv.room} ไม่สำเร็จ: ${e.message}`, true)
          failCount++
          continue
        }
      }

      if (!inv.userId) {
        toast(`ผู้พักห้อง ${inv.room} ยังไม่ได้กรอก LINE User ID`, true)
        failCount++
        continue
      }

      const invToSend = { ...inv, docNumber }
      setSendingInv(invToSend)

      try {
        const sent = await sendPdfToLine(invToSend)
        if (sent) successCount++
        else failCount++
      } catch (e) {
        toast(`ส่งห้อง ${inv.room} ไม่สำเร็จ: ${e.message}`, true)
        failCount++
      }

      await new Promise(res => setTimeout(res, 500))
    }

    setSendingInv(null)
    setBulkProcessing(false)
    setSelectedIds(new Set())

    if (failCount === 0) {
      toast(`ส่ง LINE สำเร็จ ${successCount} ห้อง`)
    } else {
      toast(`ส่งสำเร็จ ${successCount} ห้อง, ล้มเหลว ${failCount} ห้อง`, true)
    }
  }

  const selectedTotal = useMemo(() => {
    return roomInvoices.reduce((sum, ri) => {
      if (selectedIds.has(ri.room.id)) return sum + (ri.inv.total || 0)
      return sum
    }, 0)
  }, [roomInvoices, selectedIds])

  const selectedPreview = useMemo(() => {
    return roomInvoices.filter(ri => selectedIds.has(ri.room.id)).map(ri => ({
      room: ri.inv.room, tenant: ri.inv.tenant, total: ri.inv.total, saved: ri.inv._saved
    }))
  }, [roomInvoices, selectedIds])

  const handleTogglePaid = async (room, inv) => {
    if (savingIds.size > 0) return
    if (inv.paid) {
      setCancelPaymentTarget({ room, inv })
      return
    }
    setSavingIds(new Set([room.id]))
    try {
      if (inv._saved) {
        await fetch('/api/invoices', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: inv._id, paid: true }),
        })
      } else {
        await saveInvoice(room, inv, true)
      }
      await fetchAll()
      toast(`ห้อง ${inv.room} เปลี่ยนเป็นชำระแล้ว`)
    } catch (e) {
      toast(`ห้อง ${inv.room} ไม่สำเร็จ: ${e.message}`, true)
    }
    setSavingIds(new Set())
  }

  const handleCancelPaymentConfirm = async () => {
    if (!cancelPaymentTarget) return
    const { room, inv } = cancelPaymentTarget
    setCancelPaymentTarget(null)
    setSavingIds(new Set([room.id]))
    try {
      await fetch('/api/invoices', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inv._id }),
      })
      await fetchAll()
      toast(`ยกเลิกชำระห้อง ${inv.room} และลบเอกสารเรียบร้อย`)
    } catch (e) {
      toast(`ยกเลิกชำระห้อง ${inv.room} ไม่สำเร็จ: ${e.message}`, true)
    }
    setSavingIds(new Set())
  }

  const handleConfirm = () => {
    const action = confirmAction
    setConfirmAction(null)
    if (action === 'line') handleBulkLine()
    else if (action === 'save') handleBulkSave()
  }

  const handleSaveBill = async () => {
    if (!editableBillFields.tenant || !editableBillFields.room) {
      toast('กรุณากรอกชื่อผู้พักและห้องให้ครบ', true)
      return
    }
    setSavingBill(true)
    try {
      const matchedRoom = rooms.find(r => (r.roomNumber || r.number) === editableBillFields.room)
      const total = editableBillItems.reduce((s, i) => s + i.amount, 0)
      const body = {
        roomId: matchedRoom?.id || '',
        roomNumber: editableBillFields.room,
        tenantName: editableBillFields.tenant,
        month: editableBillFields.month || getCurrentMonth(),
        rent: editableBillItems.find(i => i.desc.includes('ค่าเช่า'))?.amount || 0,
        elecUnits: 0,
        elecCost: editableBillItems.find(i => i.desc.includes('ค่าไฟฟ้า'))?.amount || 0,
        waterUnits: 0,
        waterCost: editableBillItems.find(i => i.desc.includes('ค่าน้ำ'))?.amount || 0,
        commonFee: editableBillItems.find(i => i.desc.includes('ส่วนกลาง'))?.amount || 0,
        internetFee: editableBillItems.find(i => i.desc.includes('อินเทอร์เน็ต'))?.amount || 0,
        total,
        paid: createBillType === 'receipt',
        rateElec: settings.rateElec || 7,
        rateWater: settings.rateWater || 20,
      }
      await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      await fetchAll()
      toast('บันทึกเอกสารเรียบร้อย')
      setCreateBillStep(null)
      navigate('/documents')
    } catch (e) {
      toast(`บันทึกไม่สำเร็จ: ${e.message}`, true)
    } finally {
      setSavingBill(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <PageHeader title="ออกบิลห้องพัก" description="ออกใบแจ้งหนี้และใบเสร็จรับเงิน"
        action={
          <button onClick={() => { setCreateBillStep('select'); setCreateBillType('invoice') }}
            className="h-10 px-5 rounded-xl text-sm font-semibold bg-gradient-to-br from-lime-400 to-lime-500 text-neutral-900 hover:from-lime-300 hover:to-lime-400 transition-all shadow-md shadow-lime-200/50 hover:shadow-lg hover:shadow-lime-300/40 inline-flex items-center gap-2">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            สร้างบิล
          </button>
        } />

      {/* Create Bill Modal */}
      {createBillStep === 'select' && (
        <Modal open={true} onClose={() => setCreateBillStep(null)} maxWidth="max-w-2xl">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              </div>
              <div>
                <h3 className="text-base font-semibold text-neutral-800">สร้างบิล</h3>
                <p className="text-xs text-neutral-400">เลือกประเภทเอกสารที่ต้องการสร้าง</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button onClick={() => { setCreateBillType('invoice'); setCreateBillStep('edit'); setSelectedResidentId(''); setIsDailyResident(false); setEditableBillItems([]); setEditableBillFields({ docNumber: '', date: new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }), tenant: '', room: '', month: getCurrentMonth() }) }}
                className="flex flex-col items-center gap-4 p-8 rounded-2xl border-2 border-dashed border-lime-300 bg-lime-50/30 hover:bg-lime-50/60 transition-all group">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-sm">
                  <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-neutral-800">ใบแจ้งหนี้</div>
                  <div className="text-sm text-neutral-500 mt-1">Invoice</div>
                  <div className="text-xs text-neutral-400 mt-2">เลขที่เอกสาร • วันที่ • ชื่อผู้พัก • ห้อง • เดือน</div>
                </div>
              </button>

              <button onClick={() => { setCreateBillType('receipt'); setCreateBillStep('edit'); setSelectedResidentId(''); setIsDailyResident(false); setEditableBillItems([]); setEditableBillFields({ docNumber: '', date: new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }), tenant: '', room: '', month: getCurrentMonth() }) }}
                className="flex flex-col items-center gap-4 p-8 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all group">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-sm">
                  <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-neutral-800">ใบเสร็จรับเงิน</div>
                  <div className="text-sm text-neutral-500 mt-1">Receipt</div>
                  <div className="text-xs text-neutral-400 mt-2">เลขที่เอกสาร • วันที่ • ชื่อผู้พัก • ห้อง • เดือน</div>
                </div>
              </button>
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t border-neutral-100">
              <button onClick={() => setCreateBillStep(null)}
                className="h-9 px-4 rounded-xl text-sm font-medium text-neutral-500 hover:bg-neutral-100 transition-colors">
                ยกเลิก
              </button>
            </div>
          </div>
        </Modal>
      )}

      {createBillStep === 'edit' && (
        <Modal open={true} onClose={() => setCreateBillStep(null)} maxWidth="max-w-[550px]">
          <div className="p-6">
            <h3 className={`text-base font-semibold mb-4 ${createBillType === 'invoice' ? 'text-amber-700' : 'text-emerald-700'}`}>
              <svg className={`w-4 h-4 inline ${createBillType === 'invoice' ? 'text-amber-500' : 'text-emerald-500'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              {' '}{createBillType === 'invoice' ? 'ใบแจ้งหนี้' : 'ใบเสร็จรับเงิน'} — สร้างใหม่
            </h3>

            {/* Resident selector */}
            <div className="mb-4 p-4 bg-neutral-50/80 rounded-xl border border-neutral-100">
              <label className="block text-xs font-semibold text-neutral-500 mb-2 tracking-wide">
                <svg className="w-3.5 h-3.5 inline mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                เลือกผู้เช่าจากระบบ
              </label>
              <Select
                value={selectedResidentId}
                onChange={(val) => {
                  setSelectedResidentId(val || '')
                  if (!val) {
                    setEditableBillItems([])
                    setIsDailyResident(false)
                    return
                  }
                  const res = residents.find(r => r.id === val)
                  if (!res) return
                  const room = rooms.find(rm => rm.id === res.roomId)
                  if (!room) return
                  const inv = calcInv(room, invMonth || getCurrentMonth())
                  const isDaily = room?.rentalType === 'daily' || room?.rentalType === 'รายวัน'
                  setIsDailyResident(isDaily)
                  const cf = Number(settings?.commonFee) || 0
                  const inf = Number(settings?.internetFee) || 0
                  const perDay = inv.rent / (inv.days || 1)
                  const items = [
                    {
                      desc: 'ค่าเช่าห้อง',
                      detail: isDaily ? `${inv.days || 1} วัน (วันละ ${perDay.toLocaleString()} บาท)` : `ห้อง ${room.roomNumber || room.number}`,
                      amount: inv.rent,
                      ...(isDaily ? { unitPrice: perDay, unit: 'วัน' } : {}),
                    },
                    {
                      desc: 'ค่าไฟฟ้า',
                      detail: `${inv.elecUnits} หน่วย × ${inv.rateElec} บาท`,
                      amount: inv.elecCost,
                      ...(isDaily ? { unitPrice: inv.rateElec, unit: 'หน่วย' } : {}),
                    },
                    {
                      desc: 'ค่าน้ำประปา',
                      detail: inv.waterUnits <= 4 && inv.waterUnits > 0 ? 'เหมาจ่าย' : `${inv.waterUnits} หน่วย × ${inv.rateWater} บาท`,
                      amount: inv.waterCost,
                      ...(isDaily ? { unitPrice: inv.rateWater, unit: 'หน่วย' } : {}),
                    },
                    ...(cf > 0 ? [{ desc: 'ค่าส่วนกลาง', detail: '', amount: cf, ...(isDaily ? { unitPrice: cf, unit: '' } : {}) }] : []),
                    ...(inf > 0 ? [{ desc: 'ค่าอินเทอร์เน็ต', detail: '', amount: inf, ...(isDaily ? { unitPrice: inf, unit: '' } : {}) }] : []),
                  ]
                  setEditableBillItems(items)
                  setEditableBillFields(prev => ({
                    ...prev,
                    tenant: res.name || '',
                    room: room ? (room.roomNumber || room.number || '') : '',
                  }))
                }}
                options={(() => {
                  const monthly = []
                  const daily = []
                  for (const r of residents) {
                    if (!r.name) continue
                    const room = rooms.find(rm => rm.id === r.roomId)
                    const roomLabel = room ? `ห้อง ${room.roomNumber || room.number}` : ''
                    const opt = { value: r.id, label: `${r.name}${roomLabel ? ` — ${roomLabel}` : ''}` }
                    const isDaily = room?.rentalType === 'daily' || room?.rentalType === 'รายวัน'
                    if (isDaily) daily.push(opt)
                    else monthly.push(opt)
                  }
                  monthly.sort((a, b) => a.label.localeCompare(b.label, 'th'))
                  daily.sort((a, b) => a.label.localeCompare(b.label, 'th'))
                  return [
                    { value: '', label: '— เลือกผู้เช่า —' },
                    { value: '__monthly_header', label: 'รายเดือน', disabled: true },
                    ...monthly,
                    { value: '__daily_header', label: 'รายวัน', disabled: true },
                    ...daily,
                  ]
                })()}
                searchable
                placeholder="พิมพ์ค้นหาชื่อผู้เช่า..."
              />
              <p className="text-[10px] text-neutral-400 mt-1.5">
                เลือกผู้เช่าแล้วระบบจะกรอกชื่อและห้องให้อัตโนมัติ
              </p>
            </div>

            <PreviewWrapper>
              <EditableBillPreview
                type={createBillType}
                isDaily={isDailyResident}
                fields={editableBillFields}
                items={editableBillItems}
                onFieldChange={(key, value) => setEditableBillFields(prev => ({ ...prev, [key]: value }))}
                onItemsChange={(newItems) => setEditableBillItems(newItems)}
              />
            </PreviewWrapper>
            <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
              <button onClick={() => setCreateBillStep('select')}
                className="h-9 px-4 rounded-xl text-sm font-medium text-neutral-500 hover:bg-neutral-100 transition-colors">
                ← เลือกประเภทใหม่
              </button>
              <button onClick={handleSaveBill} disabled={savingBill}
                className={`h-9 px-6 rounded-xl text-sm font-medium text-white transition-all shadow-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap ${
                  savingBill ? 'opacity-50 pointer-events-none' : ''
                } ${
                  createBillType === 'invoice'
                    ? 'bg-gradient-to-br from-lime-400 to-lime-500 hover:from-lime-300 hover:to-lime-400 shadow-lime-200/50'
                    : 'bg-gradient-to-br from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 shadow-emerald-200/50'
                }`}>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                {savingBill ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
              <button onClick={() => setCreateBillStep(null)}
                className={`h-9 px-4 rounded-xl text-sm font-medium text-neutral-600 bg-neutral-100 hover:bg-neutral-200 transition-colors`}>
                ปิด
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Document Type Buttons */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {DOC_TABS.map(t => {
          const isActive = activeTab === t.key
          return (
            <button key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-2 sm:gap-4 p-3 sm:p-5 rounded-2xl border-2 transition-all text-left ${
                isActive ? t.active : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}>
              <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-xl sm:text-2xl shrink-0 ${
                isActive ? t.iconActive : 'bg-neutral-100'
              }`}>
                {t.icon}
              </div>
              <div className="min-w-0">
                <div className={`text-sm sm:text-base font-bold truncate ${isActive ? t.textActive : 'text-neutral-700'}`}>{t.title}</div>
                <div className="text-[10px] sm:text-xs text-neutral-400 mt-0.5 hidden sm:block">{t.desc}</div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Main Card with Tabs Inside */}
      <Card>
        <CardContent className="pt-0">
          {/* Rental Type Tabs */}
          <div className="flex items-center border-b border-neutral-100">
            {RENTAL_TABS.map(t => (
              <button key={t.key}
                onClick={() => { setRentalTab(t.key); setSelectedIds(new Set()) }}
                className={`px-6 py-3 text-sm font-semibold transition-all border-b-2 -mb-px ${
                  rentalTab === t.key
                    ? 'border-lime-500 text-lime-600 bg-lime-50/50'
                    : 'border-transparent text-neutral-400 hover:text-neutral-600'
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Month Picker + Actions */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 p-5 pb-0">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-sm font-medium text-neutral-600 whitespace-nowrap">เดือน:</span>
              <div className="flex-1 min-w-0">
                <DatePickerField
                  selected={invDate}
                  onChange={handleMonthChange}
                  showMonthPicker
                  placeholder="เลือกเดือน"
                />
              </div>
              <ReloadButton onReload={handleReload} />
            </div>
            <div className="flex gap-2 sm:ml-auto w-full sm:w-auto md:hidden">
              <BulkActions
                onLine={rentalTab === 'monthly' ? () => setConfirmAction('line') : null}
                onSave={() => setConfirmAction('save')}
                disabledLine={selectedIds.size === 0 || bulkProcessing}
                disabledSave={selectedIds.size === 0 || savingIds.size > 0}
              />
            </div>
          </div>
 
          {/* Table Header */}
          <div className="flex items-center gap-2.5 px-5 pt-5 pb-3">
            <div className={`w-2 h-2 rounded-full ${activeTab === 'invoice' ? 'bg-lime-400' : 'bg-emerald-400'}`} />
            <h3 className="text-sm font-semibold text-neutral-800">
              {activeTab === 'invoice' ? 'รายการใบแจ้งหนี้' : 'รายการใบเสร็จรับเงิน'}
            </h3>
          </div>

          {displayRooms.length === 0 || (rentalTab === 'daily' && !hasDailyCheckinsInMonth) ? (
            <EmptyState icon={<svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>} title="ไม่มีข้อมูล" description={rentalTab === 'daily' && !hasDailyCheckinsInMonth ? 'เดือนนี้ไม่มีห้องพักรายวันที่เช็คอิน' : 'เพิ่มผู้พักในห้องก่อนจึงจะออกเอกสารได้'} />
          ) : (
            <>
              <div className="px-5 pb-5">
                <div className="border border-neutral-100 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="hidden md:table-header-group">
                      <tr className="bg-neutral-50/80">
                        <th className="text-left px-4 py-3.5 w-10">
                          <input type="checkbox" checked={selectedIds.size === displayRooms.length && displayRooms.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-neutral-300 text-lime-500 focus:ring-lime-400" />
                        </th>
                        {(rentalTab === 'daily' ? DAILY_HEADERS : MONTHLY_HEADERS).map(h => (
                          <th key={h} className="text-left px-4 py-3.5 text-xs font-semibold text-neutral-500 tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-50">
                      {roomInvoices.map(({ room: r, inv, docNumber }) => {
                          const res = residentById[r.residentId]
                          return (
                          <tr key={r.id} onClick={() => toggleSelect(r.id)} className="block md:table-row md:p-0 bg-white md:bg-transparent border-b md:border-b-0 border-neutral-100 last:border-b-0 cursor-pointer hover:bg-lime-50/30 active:bg-lime-100/40 transition-colors">
                            {/* Mobile card */}
                            <td colSpan={99} className="block md:hidden p-3 w-full">
                              <div className="space-y-2 w-full">
                                <div className="flex items-center gap-2.5">
                                  <input type="checkbox" checked={selectedIds.has(r.id)} onChange={() => toggleSelect(r.id)}
                                    onClick={e => e.stopPropagation()}
                                    className="w-5 h-5 rounded border-neutral-300 text-lime-500 focus:ring-lime-400 shrink-0" />
                                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-lime-400 to-lime-500 text-neutral-900 text-xs font-bold shadow-sm shrink-0">{r.roomCode || inv.room}</span>
                                  <span className="font-medium text-neutral-800 truncate">{inv.tenant}</span>
                                </div>
                                <div className="flex items-center gap-2 bg-neutral-50 rounded-lg px-3 py-2 border border-neutral-100/50">
                                  <span className="text-[10px] font-medium text-neutral-400 shrink-0">เลขที่เอกสาร</span>
                                  <span className="font-mono text-[11px] text-neutral-600 truncate">{docNumber}</span>
                                </div>
                                {rentalTab === 'daily' ? (
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <div className="bg-lime-50/60 rounded-lg px-2.5 py-2 border border-lime-100/40">
                                      <div className="text-[10px] text-lime-600 font-medium">เช็คอิน</div>
                                      <div className="font-semibold text-neutral-800 text-xs truncate">{formatTHDateShort(res?.moveInDate)}</div>
                                    </div>
                                    <div className="bg-amber-50/60 rounded-lg px-2.5 py-2 border border-amber-100/40">
                                      <div className="text-[10px] text-amber-500 font-medium">เช็คเอาท์</div>
                                      <div className="font-semibold text-neutral-800 text-xs truncate">{formatTHDateShort(res?.moveOutDate)}</div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-3 gap-1.5">
                                    <div className="bg-sky-50/60 rounded-lg px-2.5 py-2 border border-sky-100/40">
                                      <div className="text-[10px] text-sky-500 font-medium">ค่าเช่า</div>
                                      <div className="font-semibold text-neutral-800">{inv.rent.toLocaleString()}</div>
                                    </div>
                                    <div className="bg-amber-50/60 rounded-lg px-2.5 py-2 border border-amber-100/40">
                                      <div className="text-[10px] text-amber-500 font-medium">ค่าไฟ</div>
                                      <div className="font-semibold text-neutral-800">{inv.elecCost.toLocaleString()}<span className="text-[11px] text-neutral-400 ml-0.5">({inv.elecUnits}u)</span></div>
                                    </div>
                                    <div className="bg-cyan-50/60 rounded-lg px-2.5 py-2 border border-cyan-100/40">
                                      <div className="text-[10px] text-cyan-600 font-medium">ค่าน้ำ</div>
                                      <div className="font-semibold text-neutral-800">{inv.waterCost.toLocaleString()}<span className="text-[11px] text-neutral-400 ml-0.5">({inv.waterUnits}u)</span></div>
                                    </div>
                                  </div>
                                )}
                                <div className="flex items-center justify-between pt-2 mt-0.5 border-t border-neutral-100">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-neutral-900">{inv.total.toLocaleString()} บาท</span>
                                    {rentalTab === 'daily' && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 text-[11px] font-semibold">{inv.days || 1} คืน</span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <StatusBadge paid={inv.paid} onClick={() => handleTogglePaid(r, inv)} />
                                    <button onClick={e => { e.stopPropagation(); handleView(inv, docNumber) }}
                                      className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors border ${
                                        activeTab === 'invoice'
                                          ? 'bg-lime-50 text-lime-700 hover:bg-lime-100 border-lime-100'
                                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-100'
                                      }`}>ดู</button>
                                  </div>
                                </div>
                              </div>
                            </td>
                            {/* Desktop cells */}
                            <td className="hidden md:table-cell px-4 py-3.5 select-none">
                              <input type="checkbox" checked={selectedIds.has(r.id)} onChange={() => toggleSelect(r.id)} onClick={e => e.stopPropagation()} className="w-4 h-4 rounded border-neutral-300 text-lime-500 focus:ring-lime-400 pointer-events-none" />
                            </td>
                            <td className="hidden md:table-cell px-4 py-3.5">
                              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-lime-400 to-lime-500 text-neutral-900 text-xs font-bold shadow-sm">{r.roomCode || inv.room}</span>
                            </td>
                            <td className="hidden md:table-cell px-4 py-3.5">
                              <span className="text-neutral-700 whitespace-nowrap">{inv.tenant}</span>
                            </td>
                            <td className="hidden md:table-cell px-4 py-3.5">
                              <span className="font-mono text-[11px] text-neutral-500 bg-neutral-50 px-2 py-0.5 rounded border border-neutral-100">{docNumber}</span>
                            </td>
                            {rentalTab === 'daily' && (
                              <td className="hidden md:table-cell px-4 py-3.5">
                                <Badge variant={inv.tenantType === 'company' ? 'warning' : 'info'} className="whitespace-nowrap">
                                  {inv.tenantType === 'company' ? 'บริษัท' : 'บุคคลทั่วไป'}
                                </Badge>
                              </td>
                            )}
                            {rentalTab !== 'daily' && (
                              <td className="hidden md:table-cell px-4 py-3.5">
                                <span className="text-neutral-700 whitespace-nowrap">{inv.rent.toLocaleString()}</span>
                              </td>
                            )}
                            {rentalTab === 'daily' ? (
                              <>
                                <td className="hidden md:table-cell px-4 py-3.5">
                                  <span className="text-neutral-700 whitespace-nowrap">{formatTHDateShort(res?.moveInDate)}</span>
                                </td>
                                <td className="hidden md:table-cell px-4 py-3.5">
                                  <span className="text-neutral-700 whitespace-nowrap">{formatTHDateShort(res?.moveOutDate)}</span>
                                </td>
                                <td className="hidden md:table-cell px-4 py-3.5">
                                  <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold">{inv.days || 1} คืน</span>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="hidden md:table-cell px-4 py-3.5">
                                  <span className="text-neutral-700 whitespace-nowrap">{inv.elecCost.toLocaleString()}<span className="text-neutral-400 text-xs ml-1">({inv.elecUnits}u)</span></span>
                                </td>
                                <td className="hidden md:table-cell px-4 py-3.5">
                                  <span className="text-neutral-700 whitespace-nowrap">{inv.waterCost.toLocaleString()}<span className="text-neutral-400 text-xs ml-1">({inv.waterUnits}u)</span></span>
                                </td>
                              </>
                            )}
                            <td className="hidden md:table-cell px-4 py-3.5">
                              <span className="text-base font-bold text-neutral-800 whitespace-nowrap">{inv.total.toLocaleString()} บาท</span>
                            </td>
                            <td className="hidden md:table-cell px-4 py-3.5">
                              <StatusBadge paid={inv.paid} onClick={() => handleTogglePaid(r, inv)} />
                            </td>
                            <td className="hidden md:table-cell px-4 py-3.5">
                              <div className="flex gap-1.5">
                                <button onClick={e => { e.stopPropagation(); handleView(inv, docNumber) }} className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors border ${
                                  activeTab === 'invoice'
                                    ? 'bg-lime-50 text-lime-700 hover:bg-lime-100 border-lime-100'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-100'
                                }`}>ดู</button>
                              </div>
                            </td>
                        </tr>
                      )
                    })}
                    </tbody>
                  </table>
                </div>

                {/* Summary Footer */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-4 pt-4 border-t border-neutral-100">
                  <div className="flex items-center gap-6 text-sm">
                    <span className="text-neutral-500">รวมทั้งสิ้น <span className="font-semibold text-neutral-800">{selectedIds.size}</span> {activeTab === 'invoice' ? 'ใบแจ้งหนี้' : 'ใบเสร็จ'}</span>
                    <span className="text-lg font-bold text-lime-600">{selectedTotal.toLocaleString()} บาท</span>
                  </div>
                  <div className="flex gap-2">
                    <BulkActions
                      onLine={rentalTab === 'monthly' ? () => setConfirmAction('line') : null}
                      onSave={() => setConfirmAction('save')}
                      disabledLine={selectedIds.size === 0 || bulkProcessing}
                      disabledSave={selectedIds.size === 0 || savingIds.size > 0}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {sendingInv && (
        <div className="fixed left-0 top-0 -z-50 opacity-0 pointer-events-none" aria-hidden="true">
          {activeTab === 'invoice' ? <InvoicePreview inv={sendingInv} /> : <ReceiptPreview inv={sendingInv} />}
        </div>
      )}

      {confirmAction && (
        <Modal open={true} onClose={() => setConfirmAction(null)} maxWidth="max-w-md">
          <div className="p-5">
            <h3 className="text-base font-bold text-neutral-800 mb-1">
              {confirmAction === 'line' ? 'ส่ง LINE' : 'ชำระทั้งหมด'}
            </h3>
            <p className="text-xs text-neutral-500 mb-4">
              ยืนยันการ{confirmAction === 'line' ? 'ส่ง LINE' : 'ชำระ'} {selectedPreview.length} รายการ?
            </p>
            <div className="max-h-52 overflow-y-auto space-y-1.5 mb-5">
              {selectedPreview.map((item, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 bg-neutral-50 rounded-lg">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold text-neutral-800 shrink-0">ห้อง {item.room}</span>
                    <span className="text-[11px] text-neutral-500 truncate">{item.tenant || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.saved && <span className="text-[10px] text-green-500 font-medium">ชำระแล้ว</span>}
                    <span className="text-xs font-bold text-lime-600">{item.total.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setConfirmAction(null)}
                className="flex-1 h-9 rounded-xl text-xs font-medium text-neutral-600 bg-neutral-100 hover:bg-neutral-200 transition-colors">
                ยกเลิก
              </button>
              <button onClick={handleConfirm}
                className="flex-1 h-9 rounded-xl text-xs font-medium text-white bg-lime-500 hover:bg-lime-600 transition-colors shadow-sm">
                {confirmAction === 'line' ? 'ยืนยันส่ง LINE' : 'ยืนยันชำระ'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {cancelPaymentTarget && (
        <Modal open={true} onClose={() => setCancelPaymentTarget(null)} maxWidth="max-w-md">
          <div className="p-5">
            <h3 className="text-base font-bold text-neutral-800 mb-1">ยกเลิกการชำระ</h3>
            <p className="text-sm text-neutral-600 mb-5">
              ต้องการยกเลิกชำระห้อง <strong>{cancelPaymentTarget.inv.room}</strong> ({cancelPaymentTarget.inv.tenant}) และลบเอกสารนี้ทิ้งใช่หรือไม่?
            </p>
            <div className="flex gap-2">
              <button onClick={() => setCancelPaymentTarget(null)}
                className="flex-1 h-9 rounded-xl text-xs font-medium text-neutral-600 bg-neutral-100 hover:bg-neutral-200 transition-colors">
                ไม่ใช่
              </button>
              <button onClick={handleCancelPaymentConfirm}
                className="flex-1 h-9 rounded-xl text-xs font-medium text-white bg-red-500 hover:bg-red-600 transition-colors shadow-sm">
                ใช่, ยกเลิกชำระ
              </button>
            </div>
          </div>
        </Modal>
      )}
    </motion.div>
  )
}
