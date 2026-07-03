import { useState, useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { naturalSortRoomNumber } from '../lib/constants'
import DatePickerField from './ui/datepicker'
import Select from './ui/select'
import Badge from './ui/badge'
import Modal from './ui/modal'
import Button from './ui/button'
import Input from './ui/input'

function parseDate(dateStr) {
  if (!dateStr) return null
  if (dateStr instanceof Date) {
    return isNaN(dateStr.getTime()) ? null : dateStr
  }
  if (typeof dateStr === 'string') {
    const d = new Date(dateStr)
    return isNaN(d.getTime()) ? null : d
  }
  return null
}

function fmtDate(date) {
  if (!date) return ''
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function ResidentModal() {
  const { editResident, rooms, residents, lineUsers, saveResident, setModal, viewOnly, setViewOnly, setEditResident } = useApp()
  const ro = viewOnly && editResident
  const isNewForRoom = editResident && editResident.roomId && !editResident.id
  const isNew = !editResident?.id && !isNewForRoom

  const [rentalTypeStep, setRentalTypeStep] = useState(isNew ? 'select' : 'form')
  const [rentalType, setRentalType] = useState((editResident?.rentalType === 'daily' || editResident?.rentalType === 'รายวัน') ? 'daily' : 'monthly')
  const [tenantType, setTenantType] = useState(editResident?.tenantType === 'company' ? 'company' : 'individual')

  const [name, setName] = useState(editResident?.name || '')
  const [idCard, setIdCard] = useState(editResident?.idCard || '')
  const [phone, setPhone] = useState(editResident?.phone || '')
  const [email, setEmail] = useState(editResident?.email || '')
  const [roomId, setRoomId] = useState(editResident?.roomId || '')
  const [deposit, setDeposit] = useState(editResident?.deposit?.toString() || '')
  const [licensePlate, setLicensePlate] = useState(editResident?.licensePlate || '')
  const [emergencyContact, setEmergencyContact] = useState(editResident?.emergencyContact || '')
  const [emergencyPhone, setEmergencyPhone] = useState(editResident?.emergencyPhone || '')
  const [lineUserId, setLineUserId] = useState(editResident?.lineUserId || '')
  const [companyName, setCompanyName] = useState(editResident?.companyName || '')
  const [companyAddress, setCompanyAddress] = useState(editResident?.companyAddress || '')
  const [companyTaxId, setCompanyTaxId] = useState(editResident?.companyTaxId || '')

  const [moveInDate, setMoveInDate] = useState(parseDate(editResident?.moveInDate))
  const [moveOutDate, setMoveOutDate] = useState(parseDate(editResident?.moveOutDate))

  const [note, setNote] = useState(editResident?.note || '')

  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const occupiedRoomIds = useMemo(() => {
    if (editResident) {
      return residents.filter(r => r.id !== editResident.id).map(r => r.roomId)
    }
    return residents.map(r => r.roomId)
  }, [residents, editResident])

  const availableRooms = useMemo(() => {
    const filtered = rooms.filter(r => {
      const isOccupied = occupiedRoomIds.includes(r.id)
      if (rentalType === 'daily') return !isOccupied && (r.rentalType === 'daily' || r.rentalType === 'รายวัน')
      return !isOccupied && (r.rentalType !== 'daily' && r.rentalType !== 'รายวัน')
    })
    filtered.sort(naturalSortRoomNumber)
    return filtered
  }, [rooms, occupiedRoomIds, rentalType])

  const selectedRoom = rooms.find(r => r.id === roomId)

  const roomOptions = useMemo(() => {
    if (isNewForRoom) return []
    const opts = []
    if (editResident && selectedRoom && !availableRooms.find(r => r.id === roomId)) {
      opts.push({ value: roomId, label: `ห้อง ${selectedRoom.roomNumber || selectedRoom.number} (แก้ไข)` })
    }
    opts.push({ value: '', label: '-- เลือกห้อง --' })
    availableRooms.forEach(r => {
      const rentLabel = (r.rentalType === 'daily' || r.rentalType === 'รายวัน') ? 'รายวัน' : 'รายเดือน'
      opts.push({ value: r.id, label: `ห้อง ${r.roomNumber || r.number} (${rentLabel})` })
    })
    return opts
  }, [availableRooms, editResident, selectedRoom, roomId, isNewForRoom])

  const lineOptions = useMemo(() => {
    const opts = [{ value: '', label: '— ไม่เชื่อมโยง LINE —' }]
    lineUsers.filter(u => u.isFollowing && (!u.residentId || u.residentId === editResident?.id)).forEach(u => {
      opts.push({ value: u.userId, label: `${u.displayName} (${u.userId.slice(0, 12)}...)${!u.isActive ? ' [ปิดใช้งาน]' : ''}` })
    })
    return opts
  }, [lineUsers, editResident])

  const formatDeposit = (val) => {
    const num = val.replace(/[^\d]/g, '')
    if (!num) return ''
    return Number(num).toLocaleString()
  }

  const handleIdCard = (val) => {
    const nums = val.replace(/\D/g, '').slice(0, 13)
    setIdCard(nums)
  }

  const handlePhone = (val) => {
    const nums = val.replace(/\D/g, '').slice(0, 10)
    setPhone(nums)
  }

  const handleEmergencyPhone = (val) => {
    const nums = val.replace(/\D/g, '').slice(0, 10)
    setEmergencyPhone(nums)
  }

  const handleDeposit = (val) => {
    const nums = val.replace(/[^\d]/g, '')
    setDeposit(nums)
  }

  const validate = () => {
    const errs = {}
    if (!name.trim()) errs.name = 'กรุณากรอกชื่อ-นามสกุล'
    if (rentalType !== 'daily') {
      if (!idCard) errs.idCard = 'กรุณากรอกเลขบัตรประชาชน'
      else if (idCard.length !== 13) errs.idCard = 'เลขบัตรประชาชนต้องมี 13 หลัก'
      if (!phone) errs.phone = 'กรุณากรอกเบอร์โทร'
      else if (phone.length < 9) errs.phone = 'เบอร์โทรไม่ถูกต้อง'
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'รูปแบบอีเมลไม่ถูกต้อง'
    if (!moveInDate) errs.moveInDate = rentalType === 'daily' ? 'กรุณาเลือกวันเช็คอิน' : 'กรุณาเลือกวันที่เข้าพัก'
    if (!moveOutDate) errs.moveOutDate = rentalType === 'daily' ? 'กรุณาเลือกวันเช็คเอาท์' : 'กรุณาเลือกวันหมดสัญญา'
    if (rentalType === 'monthly' && (deposit === '' || isNaN(Number(deposit)))) errs.deposit = 'กรุณากรอกค่ามัดจำ'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    const data = {
      id: editResident?.id || undefined,
      name: name.trim(),
      idCard,
      phone,
      email: email.trim(),
      roomId,
      moveInDate: fmtDate(moveInDate),
      moveOutDate: fmtDate(moveOutDate),
      deposit: Number(deposit) || 0,
      licensePlate: licensePlate.trim(),
      emergencyContact: emergencyContact.trim(),
      emergencyPhone,
      lineUserId,
      rentalType,
      tenantType,
      companyName: companyName.trim(),
      companyAddress: companyAddress.trim(),
      companyTaxId,
      note: note.trim(),
    }
    await saveResident(data)
    setSaving(false)
  }

  const handleSelectRentalType = (type) => {
    setRentalType(type === 'รายวัน' || type === 'daily' ? 'daily' : 'monthly')
    setRentalTypeStep('form')
  }

  const handleBackToSelect = () => {
    setRentalTypeStep('select')
    setRentalType('monthly')
  }

  const lineName = lineUsers.find(u => u.userId === lineUserId)?.displayName

  const renderRentalTypeSelect = () => (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        </div>
        <div>
          <h3 className="text-base font-semibold text-neutral-800">เพิ่มผู้พักอาศัย</h3>
          <p className="text-xs text-neutral-400">เลือกประเภทการเข้าพัก</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button onClick={() => handleSelectRentalType('รายเดือน')}
          className="flex flex-col items-center gap-4 p-8 rounded-2xl border-2 border-dashed border-lime-300 bg-lime-50/30 hover:bg-lime-50/60 transition-all group">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-sm">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-neutral-800">รายเดือน</div>
            <div className="text-sm text-neutral-500 mt-1">เช่ารายเดือน มีสัญญาเช่า</div>
            <div className="text-xs text-neutral-400 mt-2">วันที่เข้าพัก • วันหมดสัญญา • ค่ามัดจำ</div>
          </div>
        </button>

        <button onClick={() => handleSelectRentalType('รายวัน')}
          className="flex flex-col items-center gap-4 p-8 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/30 hover:bg-sky-50/60 transition-all group">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-400 to-sky-500 flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-sm">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/><path d="M9 18v.01"/></svg>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-neutral-800">รายวัน</div>
            <div className="text-sm text-neutral-500 mt-1">เช่ารายวัน พักชั่วคราว</div>
            <div className="text-xs text-neutral-400 mt-2">เช็คอิน • เช็คเอาท์ • ค่ามัดจำ • ทะเบียนรถ</div>
          </div>
        </button>
      </div>

      <div className="flex justify-end mt-6 pt-4 border-t border-neutral-100">
        <Button variant="ghost" onClick={() => setModal(null)}>ยกเลิก</Button>
      </div>
    </div>
  )

  const renderForm = () => {
    if (ro) {
      const fmtDate = (d) => d ? `${d.getDate()} ${d.toLocaleString('default', { month: 'long' })} ${d.getFullYear() + 543}` : null
      const roomLabel = selectedRoom ? `ห้อง ${selectedRoom.roomNumber || selectedRoom.number}` : ''
      const roomPrice = selectedRoom ? `ค่าเช่า ${(selectedRoom.rentPrice || selectedRoom.rent)?.toLocaleString()} บาท/${rentalType === 'daily' ? 'วัน' : 'เดือน'}` : ''
      const typeLabel = rentalType === 'daily' ? 'รายวัน' : 'รายเดือน'
      const fmtIdCard = (v) => v ? v.replace(/(\d{1})(\d{4})(\d{5})(\d{2})(\d{1})/, '$1-$2-$3-$4-$5') : null

      return (
        <div>
          {/* Hero header */}
          <div className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-lime-500/10 via-lime-400/5 to-transparent" />
            <div className="relative px-6 pt-8 pb-6">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 shadow-lg shadow-lime-200/40">
                  <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-neutral-800 truncate">{name}{deposit ? <span className="text-base font-normal text-neutral-500"> (มัดจำ {Number(deposit).toLocaleString()})</span> : null}</h2>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-lime-50 text-lime-700 border border-lime-200/50">{typeLabel}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-sm text-neutral-500">
                    {roomLabel && <span>{roomLabel}</span>}
                    {roomPrice && <><span className="text-neutral-300">•</span><span>{roomPrice}</span></>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Content sections */}
          <div className="px-6 py-5 space-y-4">
            {/* Contact */}
            <div className="bg-lime-50/30 rounded-2xl p-4 border border-lime-100/40">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-lg bg-lime-100 flex items-center justify-center">
                  <svg className="w-3.5 h-3.5 text-lime-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                </div>
                <span className="text-xs font-semibold text-lime-700 tracking-wide">ข้อมูลติดต่อ</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {phone && (
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">เบอร์โทรศัพท์</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{phone}</div>
                  </div>
                )}
                {email && (
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">อีเมล</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5 break-all">{email}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Identity & Room */}
            <div className="bg-sky-50/30 rounded-2xl p-4 border border-sky-100/40">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-lg bg-sky-100 flex items-center justify-center">
                  <svg className="w-3.5 h-3.5 text-sky-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
                </div>
                <span className="text-xs font-semibold text-sky-700 tracking-wide">เอกสารและห้องพัก</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {fmtIdCard(idCard) && (
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">เลขบัตรประชาชน</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{fmtIdCard(idCard)}</div>
                  </div>
                )}
                {selectedRoom && (
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">ห้องพัก</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{roomLabel} — {roomPrice}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Dates */}
            <div className="bg-amber-50/30 rounded-2xl p-4 border border-amber-100/40">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center">
                  <svg className="w-3.5 h-3.5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                </div>
                <span className="text-xs font-semibold text-amber-700 tracking-wide">วันที่</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-6">
                {fmtDate(moveInDate) && (
                  <div className="flex-1">
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">{rentalType === 'daily' ? 'เช็คอิน' : 'วันที่เข้าพัก'}</div>
                    <div className="text-sm font-semibold text-neutral-800 mt-0.5">{fmtDate(moveInDate)}</div>
                  </div>
                )}
                {fmtDate(moveOutDate) && (
                  <div className="flex-1">
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">{rentalType === 'daily' ? 'เช็คเอาท์' : 'วันหมดสัญญา'}</div>
                    <div className="text-sm font-semibold text-neutral-800 mt-0.5">{fmtDate(moveOutDate)}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Monthly extras */}
            {rentalType === 'monthly' && (
              <div className="bg-violet-50/30 rounded-2xl p-4 border border-violet-100/40">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-violet-100 flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-violet-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                  </div>
                  <span className="text-xs font-semibold text-violet-700 tracking-wide">ข้อมูลเพิ่มเติม</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">ค่ามัดจำ</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{deposit ? `${Number(deposit).toLocaleString()} บาท` : <span className="text-neutral-300 italic">—</span>}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">ชื่อผู้ติดต่อฉุกเฉิน</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{emergencyContact || <span className="text-neutral-300 italic">—</span>}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">เบอร์โทรฉุกเฉิน</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{emergencyPhone || <span className="text-neutral-300 italic">—</span>}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">LINE</div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{lineName || <span className="text-neutral-300 italic">—</span>}</div>
                  </div>
                </div>
              </div>
            )}

            {note && (
              <div className="bg-neutral-50/30 rounded-2xl p-4 border border-neutral-100/40">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-neutral-100 flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-neutral-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  </div>
                  <span className="text-xs font-semibold text-neutral-700 tracking-wide">หมายเหตุ</span>
                </div>
                <div className="text-sm text-neutral-700 whitespace-pre-wrap">{note}</div>
              </div>
            )}

            {/* Daily deposit info */}
            {rentalType === 'daily' && deposit ? (
              <div className="bg-violet-50/30 rounded-2xl p-4 border border-violet-100/40">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-violet-100 flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-violet-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                  </div>
                  <span className="text-xs font-semibold text-violet-700 tracking-wide">ค่ามัดจำ</span>
                </div>
                <div>
                  <div className="text-sm font-medium text-neutral-800">{Number(deposit).toLocaleString()} บาท</div>
                </div>
              </div>
            ) : null}

            {/* Daily company info */}
            {rentalType === 'daily' && tenantType === 'company' && (
              <div className="bg-amber-50/30 rounded-2xl p-4 border border-amber-100/40">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                  </div>
                  <span className="text-xs font-semibold text-amber-700 tracking-wide">ข้อมูลบริษัท</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3">
                  {companyName && (
                    <div>
                      <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">ชื่อบริษัท</div>
                      <div className="text-sm font-medium text-neutral-800 mt-0.5">{companyName}</div>
                    </div>
                  )}
                  {companyAddress && (
                    <div>
                      <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">ที่อยู่บริษัท</div>
                      <div className="text-sm font-medium text-neutral-800 mt-0.5">{companyAddress}</div>
                    </div>
                  )}
                  {companyTaxId && (
                    <div>
                      <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">เลขประจำตัวผู้เสียภาษี</div>
                      <div className="text-sm font-medium text-neutral-800 mt-0.5">{companyTaxId}</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex gap-3 justify-end px-6 py-4 border-t border-neutral-100 bg-neutral-50/50 rounded-b-2xl">
            <Button variant="ghost" onClick={() => setModal(null)}>ปิด</Button>
            <Button onClick={() => { setViewOnly(false); setEditResident(editResident) }}>
              <svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg> แก้ไขข้อมูล
            </Button>
          </div>
        </div>
      )
    }

    return (
    <div>
      <div className="px-6 pt-6 pb-4 border-b border-neutral-100 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm"><svg className="w-5 h-5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-neutral-800">
            {ro ? 'ดูข้อมูลผู้พัก' : isNewForRoom ? `เพิ่มผู้พัก — ห้อง ${selectedRoom?.roomNumber || selectedRoom?.number || ''}` : editResident ? 'แก้ไขข้อมูลผู้พัก' : rentalType === 'daily' ? 'เพิ่มผู้พักรายวัน' : 'เพิ่มผู้พักรายเดือน'}
          </h3>
          <p className="text-xs text-neutral-400">
            {ro ? 'รายละเอียดข้อมูลผู้พักอาศัย' : isNewForRoom ? 'เพิ่มผู้พักใหม่ให้กับห้องนี้' : editResident ? 'แก้ไขข้อมูลผู้พักอาศัยในระบบ' : rentalType === 'daily' ? 'เพิ่มผู้พักรายวันใหม่ในระบบ' : 'เพิ่มผู้พักรายเดือนใหม่ในระบบ'}
          </p>
        </div>
        {!ro && !isNewForRoom && !editResident && (
          <button onClick={handleBackToSelect} className="text-xs text-lime-600 hover:text-lime-700 font-medium">
            ← เปลี่ยนประเภท
          </button>
        )}
      </div>

      <div className="px-6 py-5 space-y-5">
        {rentalType === 'daily' && !ro && (
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">ประเภทผู้พัก</label>
            <div className="flex gap-3">
              <button type="button" onClick={() => setTenantType('individual')}
                className={`flex-1 h-10 px-4 rounded-xl text-sm font-medium border transition-all ${tenantType === 'individual' ? 'bg-sky-50 border-sky-400 text-sky-700' : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300'}`}>
                บุคคลทั่วไป
              </button>
              <button type="button" onClick={() => setTenantType('company')}
                className={`flex-1 h-10 px-4 rounded-xl text-sm font-medium border transition-all ${tenantType === 'company' ? 'bg-amber-50 border-amber-400 text-amber-700' : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300'}`}>
                บริษัท / องค์กร
              </button>
            </div>
          </div>
        )}

        {rentalType === 'daily' && tenantType === 'company' && !ro && (
          <>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">ชื่อบริษัท</label>
              <input type="text" value={companyName} onChange={e => setCompanyName(e.target.value)}
                placeholder="ชื่อบริษัท / องค์กร"
                className="w-full h-10 px-3.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 placeholder:text-neutral-400 transition-all duration-200 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">ที่อยู่บริษัท</label>
              <input type="text" value={companyAddress} onChange={e => setCompanyAddress(e.target.value)}
                placeholder="เลขที่ ถนน ตำบล อำเภอ จังหวัด"
                className="w-full h-10 px-3.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 placeholder:text-neutral-400 transition-all duration-200 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">เลขประจำตัวผู้เสียภาษี</label>
              <input type="text" value={companyTaxId} onChange={e => setCompanyTaxId(e.target.value)}
                placeholder="1-2345-67890-12-3"
                className="w-full h-10 px-3.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 placeholder:text-neutral-400 transition-all duration-200 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100" />
            </div>
          </>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ro ? (
            <>
              <div>
                <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">ชื่อ-นามสกุล</div>
                <div className="text-sm font-medium text-neutral-800 mt-0.5">{name || <span className="text-neutral-300 italic">—</span>}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">เลขบัตรประชาชน</div>
                <div className="text-sm font-medium text-neutral-800 mt-0.5">{idCard ? idCard.replace(/(\d{1})(\d{4})(\d{5})(\d{2})(\d{1})/, '$1-$2-$3-$4-$5') : <span className="text-neutral-300 italic">—</span>}</div>
              </div>
            </>
          ) : (
            <>
              <Input label="ชื่อ-นามสกุล *" value={name} onChange={e => setName(e.target.value)}
                placeholder="ชื่อ-นามสกุล" error={errors.name} autoFocus />
              <Input label={`เลขบัตรประชาชน${rentalType !== 'daily' ? ' *' : ''}`} value={idCard} onChange={e => handleIdCard(e.target.value)}
                placeholder="13 หลัก" inputMode="numeric" maxLength={13} error={errors.idCard} />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ro ? (
            <>
              <div>
                <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">เบอร์โทรศัพท์</div>
                <div className="text-sm font-medium text-neutral-800 mt-0.5">{phone || <span className="text-neutral-300 italic">—</span>}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">อีเมล</div>
                <div className="text-sm font-medium text-neutral-800 mt-0.5">{email || <span className="text-neutral-300 italic">—</span>}</div>
              </div>
            </>
          ) : (
            <>
              <Input label={`เบอร์โทรศัพท์${rentalType !== 'daily' ? ' *' : ''}`} value={phone} onChange={e => handlePhone(e.target.value)}
                placeholder="0812345678" inputMode="numeric" maxLength={10} error={errors.phone} />
              <Input label="อีเมล" type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="example@email.com" error={errors.email} />
            </>
          )}
        </div>

        {isNewForRoom ? (
          <div>
            <label className="block text-xs text-neutral-400 mb-0.5">หมายเลขห้องพัก</label>
            <div className="h-10 px-3.5 flex items-center bg-neutral-50 border border-neutral-100 rounded-xl text-sm text-neutral-700">{selectedRoom ? `ห้อง ${selectedRoom.roomNumber || selectedRoom.number} — ค่าเช่า ${(selectedRoom.rentPrice || selectedRoom.rent)?.toLocaleString()} บาท/${(selectedRoom.rentalType === 'daily' || selectedRoom.rentalType === 'รายวัน') ? 'วัน' : 'เดือน'}` : <span className="text-neutral-300 italic">—</span>}</div>
          </div>
        ) : ro ? (
          <div>
            <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">หมายเลขห้องพัก</div>
            <div className="text-sm font-medium text-neutral-800 mt-0.5">{selectedRoom ? `ห้อง ${selectedRoom.roomNumber || selectedRoom.number} — ค่าเช่า ${(selectedRoom.rentPrice || selectedRoom.rent)?.toLocaleString()} บาท/${(selectedRoom.rentalType === 'daily' || selectedRoom.rentalType === 'รายวัน') ? 'วัน' : 'เดือน'}` : <span className="text-neutral-300 italic">—</span>}</div>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">หมายเลขห้องพัก</label>
            <Select value={roomId} onChange={setRoomId} options={roomOptions} placeholder="-- เลือกห้อง --" searchable error={errors.roomId} />
            {errors.roomId && <p className="text-xs text-rose-500 mt-1">{errors.roomId}</p>}
            {selectedRoom && (
              <p className="text-xs text-neutral-400 mt-1.5">
                ค่าเช่า {(selectedRoom.rentPrice || selectedRoom.rent)?.toLocaleString()} บาท/{(selectedRoom.rentalType === 'daily' || selectedRoom.rentalType === 'รายวัน') ? 'วัน' : 'เดือน'}
                {selectedRoom.roomType ? ` — ${selectedRoom.roomType}` : ''}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ro ? (
            <>
              <div>
                <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">{rentalType === 'daily' ? 'เช็คอิน' : 'วันที่เข้าพัก'}</div>
                <div className="text-sm font-medium text-neutral-800 mt-0.5">{moveInDate ? `${moveInDate.getDate()} ${moveInDate.toLocaleString('default', { month: 'long' })} ${moveInDate.getFullYear() + 543}` : <span className="text-neutral-300 italic">—</span>}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">{rentalType === 'daily' ? 'เช็คเอาท์' : 'วันหมดสัญญา'}</div>
                <div className="text-sm font-medium text-neutral-800 mt-0.5">{moveOutDate ? `${moveOutDate.getDate()} ${moveOutDate.toLocaleString('default', { month: 'long' })} ${moveOutDate.getFullYear() + 543}` : <span className="text-neutral-300 italic">—</span>}</div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">{rentalType === 'daily' ? 'วันเช็คอิน *' : 'วันที่เข้าพัก *'}</label>
                <DatePickerField selected={moveInDate} onChange={setMoveInDate} error={errors.moveInDate} />
                {errors.moveInDate && <p className="text-xs text-rose-500 mt-1">{errors.moveInDate}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">{rentalType === 'daily' ? 'วันเช็คเอาท์ *' : 'วันหมดสัญญา *'}</label>
                <DatePickerField selected={moveOutDate} onChange={setMoveOutDate} error={errors.moveOutDate} />
                {errors.moveOutDate && <p className="text-xs text-rose-500 mt-1">{errors.moveOutDate}</p>}
              </div>
            </>
          )}
        </div>

        {rentalType === 'monthly' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ro ? (
              <div>
                <label className="block text-xs text-neutral-400 mb-0.5">ค่ามัดจำ</label>
                <div className="h-10 px-3.5 flex items-center bg-neutral-50 border border-neutral-100 rounded-xl text-sm text-neutral-700">{deposit ? `${Number(deposit).toLocaleString()} บาท` : <span className="text-neutral-300 italic">—</span>}</div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">ค่ามัดจำ *</label>
                <div className="relative">
                  <input type="text" value={deposit ? formatDeposit(deposit) : deposit} onChange={e => handleDeposit(e.target.value)}
                    placeholder="0" inputMode="numeric"
                    className={`w-full h-10 px-3.5 bg-white border rounded-xl text-sm text-neutral-800 placeholder:text-neutral-400 transition-all duration-200 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-100 ${errors.deposit ? 'border-rose-300' : 'border-neutral-200'}`} />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-400">บาท</span>
                </div>
                {errors.deposit && <p className="text-xs text-rose-500 mt-1">{errors.deposit}</p>}
              </div>
            )}
            {ro ? (
              <div>
                <label className="block text-xs text-neutral-400 mb-0.5">ชื่อผู้ติดต่อฉุกเฉิน</label>
                <div className="h-10 px-3.5 flex items-center bg-neutral-50 border border-neutral-100 rounded-xl text-sm text-neutral-700">{emergencyContact || <span className="text-neutral-300 italic">—</span>}</div>
              </div>
            ) : (
              <Input label="ชื่อผู้ติดต่อฉุกเฉิน" value={emergencyContact} onChange={e => setEmergencyContact(e.target.value)}
                placeholder="ชื่อผู้ติดต่อ" />
            )}
          </div>
        )}

        {rentalType === 'monthly' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ro ? (
              <>
                <div>
                  <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">เบอร์โทรฉุกเฉิน</div>
                  <div className="text-sm font-medium text-neutral-800 mt-0.5">{emergencyPhone || <span className="text-neutral-300 italic">—</span>}</div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-neutral-400 tracking-wide">เชื่อมโยงบัญชี LINE</div>
                  <div className="text-sm font-medium text-neutral-800 mt-0.5">{lineName || <span className="text-neutral-300 italic">—</span>}</div>
                </div>
              </>
            ) : (
              <Input label="เบอร์โทรฉุกเฉิน" value={emergencyPhone} onChange={e => handleEmergencyPhone(e.target.value)}
                placeholder="0812345678" inputMode="numeric" maxLength={10} />
            )}
            {ro ? (
              <div>
                <label className="block text-xs text-neutral-400 mb-0.5">เชื่อมโยงบัญชี LINE</label>
                <div className="h-10 px-3.5 flex items-center bg-neutral-50 border border-neutral-100 rounded-xl text-sm text-neutral-700">{lineName || <span className="text-neutral-300 italic">—</span>}</div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">เชื่อมโยงบัญชี LINE</label>
                <Select value={lineUserId} onChange={setLineUserId} options={lineOptions} placeholder="— ไม่เชื่อมโยง LINE —" />
              </div>
            )}
          </div>
        )}

        {rentalType === 'daily' && !ro && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">ค่ามัดจำ</label>
              <div className="relative">
                <input type="text" value={deposit ? formatDeposit(deposit) : deposit} onChange={e => handleDeposit(e.target.value)}
                  placeholder="0" inputMode="numeric"
                  className={`w-full h-10 px-3.5 bg-white border rounded-xl text-sm text-neutral-800 placeholder:text-neutral-400 transition-all duration-200 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 ${errors.deposit ? 'border-rose-300' : 'border-neutral-200'}`} />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-400">บาท</span>
              </div>
              {errors.deposit && <p className="text-xs text-rose-500 mt-1">{errors.deposit}</p>}
            </div>
            <Input label="ทะเบียนรถ" value={licensePlate} onChange={e => setLicensePlate(e.target.value)}
              placeholder="กข 1234 กรุงเทพมหานคร" />
          </div>
        )}

        {!ro && (
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">หมายเหตุ</label>
            <textarea value={note} onChange={e => setNote(e.target.value)}
              placeholder="หมายเหตุเพิ่มเติม..."
              rows={3}
              className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 placeholder:text-neutral-400 transition-all duration-200 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-100 resize-none" />
          </div>
        )}
      </div>

      <div className="flex gap-3 justify-end px-6 py-4 border-t border-neutral-100 bg-neutral-50/50 rounded-b-2xl">
        {ro ? (
          <>
            <Button variant="ghost" onClick={() => setModal(null)}>ปิด</Button>
            <Button onClick={() => { setViewOnly(false); setEditResident(editResident) }}><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg> แก้ไขข้อมูล</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => { setViewOnly(false); setModal(null) }} disabled={saving}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'กำลังบันทึก...' : isNewForRoom ? 'เพิ่มผู้พัก' : editResident ? 'บันทึกการเปลี่ยนแปลง' : rentalType === 'daily' ? 'เพิ่มผู้พักรายวัน' : 'เพิ่มผู้พักรายเดือน'}</Button>
          </>
        )}
      </div>
    </div>
    )
  }

  return (
    <Modal open={true} onClose={() => setModal(null)} maxWidth="max-w-2xl">
      {rentalTypeStep === 'select' && !editResident ? renderRentalTypeSelect() : renderForm()}
    </Modal>
  )
}
