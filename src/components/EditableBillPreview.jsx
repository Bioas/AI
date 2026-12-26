import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../context/AppContext'
import DatePickerField from './ui/datepicker'
import { THAI_SHORT_MONTHS, formatMonth } from '../lib/constants'

// fields.date เก็บเป็นข้อความไทย เช่น "20 ธ.ค. 2569" — แปลงไป-กลับกับ Date สำหรับ date picker
export function parseThaiDate(str) {
  const m = /^(\d{1,2})\s+(\S+)\s+(\d{4})$/.exec((str || '').trim())
  if (!m) return null
  const mi = THAI_SHORT_MONTHS.indexOf(m[2])
  if (mi < 1) return null
  return new Date(Number(m[3]) - 543, mi - 1, Number(m[1]))
}
function formatThaiDate(d) {
  return `${d.getDate()} ${THAI_SHORT_MONTHS[d.getMonth() + 1]} ${d.getFullYear() + 543}`
}
function parseYm(str) {
  const m = /^(\d{4})-(\d{2})$/.exec(str || '')
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, 1) : null
}

// dropdown เลือกห้อง — แสดงเป็นข้อความธรรมดา คลิกแล้วเมนูลอยออกมานอกกรอบตัวอย่าง (portal) เพื่อไม่ถูกตัด/ย่อตามสเกล
function RoomSelect({ value, options, onChange, color }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0, minWidth: 0 })
  const btnRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (btnRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const toggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect()
      const panelH = Math.min(240, options.length * 36 + 8)
      const flipUp = window.innerHeight - r.bottom < panelH + 8
      setPos({ top: flipUp ? r.top - panelH - 4 : r.bottom + 4, left: Math.max(8, r.right - 160), minWidth: 160 })
    }
    setOpen(!open)
  }

  const selCls = color === 'amber' ? 'bg-amber-100 text-amber-800 font-semibold' : 'bg-emerald-100 text-emerald-800 font-semibold'
  const hoverCls = color === 'amber' ? 'hover:bg-amber-50' : 'hover:bg-emerald-50'

  return (
    <>
      <button ref={btnRef} type="button" onClick={toggle}
        className={`cursor-pointer border-b border-dashed border-transparent hover:border-neutral-300 rounded px-1 -mx-1 transition-all ${value ? '' : 'text-neutral-300 italic font-normal'}`}>
        {value || 'คลิกเพื่อเลือกห้อง'}
      </button>
      {open && createPortal(
        <div ref={panelRef} className="fixed z-[9999] bg-white border border-neutral-200 rounded-xl shadow-lg overflow-y-auto p-1"
          style={{ top: pos.top, left: pos.left, minWidth: pos.minWidth, maxHeight: 240 }}>
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-neutral-400">ไม่มีห้องในประเภทนี้</div>
          ) : options.map(n => (
            <button key={n} type="button" onClick={() => { onChange(n); setOpen(false) }}
              className={`w-full text-left px-3 h-9 rounded-lg text-sm transition-colors ${n === value ? selCls : `text-neutral-700 ${hoverCls}`}`}>
              ห้อง {n}
            </button>
          ))}
        </div>, document.body)}
    </>
  )
}

function FieldInput({ value, onChange, onBlur, onKeyDown, color }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current) {
      ref.current.focus()
      ref.current.select()
    }
  }, [])
  return (
    <input
      ref={ref}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      className={`px-1.5 py-0.5 border-b-2 outline-none text-sm font-medium text-neutral-800 rounded-sm min-w-[80px] ${
        color === 'amber'
          ? 'border-amber-400 bg-amber-50/40'
          : 'border-emerald-400 bg-emerald-50/40'
      }`}
    />
  )
}

export default function EditableBillPreview({ type, isDaily, fields, items, roomOptions = [], roomRents = {}, lockRoom = false, onFieldChange, onItemsChange }) {
  const { settings } = useApp()
  const [editingKey, setEditingKey] = useState(null)
  const [editVal, setEditVal] = useState('')

  const isInvoice = type === 'invoice'
  const c = isInvoice ? 'amber' : 'emerald'
  const title = isInvoice ? 'ใบแจ้งหนี้' : 'ใบเสร็จรับเงิน'

  const itemTotal = useMemo(() => (items || []).reduce((s, i) => s + i.amount, 0), [items])

  const cellInputCls = `px-1.5 py-1 border-b border-dashed outline-none text-[13px] text-neutral-800 bg-transparent rounded-sm ${
    isInvoice ? 'border-amber-200 focus:border-amber-500 focus:bg-amber-50/40' : 'border-emerald-200 focus:border-emerald-500 focus:bg-emerald-50/40'
  }`
  const datePicker = (
    <DatePickerField plain selected={parseThaiDate(fields.date)} placeholder="คลิกเพื่อเลือกวันที่"
      onChange={d => onFieldChange('date', d ? formatThaiDate(d) : '')} />
  )
  // เลือกห้อง: รายเดือน → ใส่ "ห้อง X" ในรายละเอียดค่าเช่า / รายวัน → ใช้เลขห้องเป็นชื่อรายการค่าเช่า (ไม่ทับที่ผู้ใช้พิมพ์เอง)
  const handleRoomChange = (n) => {
    const prev = fields.room
    const rent = roomRents[n]
    onFieldChange('room', n)
    if (!onItemsChange || !items) return
    onItemsChange(items.map(it => {
      if (isDaily) {
        if (!it.isRent) return it
        // ราคา/คืน อิงตามข้อมูลห้อง แล้วคำนวณยอดตามจำนวนคืนที่มี
        const unitPrice = rent ?? it.unitPrice
        return { ...it, desc: !it.desc || it.desc === prev ? n : it.desc, unitPrice, amount: (Number(it.qty) || 0) * (Number(unitPrice) || 0) }
      }
      if (!(it.desc || '').includes('ค่าเช่า')) return it
      return {
        ...it,
        detail: !it.detail || /^ห้อง /.test(it.detail) ? `ห้อง ${n}` : it.detail,
        amount: rent ?? it.amount,
      }
    }))
  }

  // รายวัน: เปลี่ยนวันเช็คอิน/เช็คเอาท์ → คำนวณจำนวนคืนและยอดค่าเช่าใหม่
  const handleStayChange = (key, d) => {
    const str = d ? formatThaiDate(d) : ''
    onFieldChange(key, str)
    const inD = parseThaiDate(key === 'checkIn' ? str : fields.checkIn)
    const outD = parseThaiDate(key === 'checkOut' ? str : fields.checkOut)
    if (!inD || !outD || !items) return
    const nights = Math.max(0, Math.round((outD - inD) / 86400000))
    onItemsChange(items.map(it => it.isRent
      ? { ...it, qty: nights, amount: nights * (Number(it.unitPrice) || 0) }
      : it))
  }
  const numOrNull = (v) => (v === '' ? null : Number(v))

  // แก้ไขรายการ — โหมดรายวันคำนวณจำนวนเงิน = จำนวน × ราคา/หน่วย อัตโนมัติ
  const updateItem = (idx, patch) => {
    const next = items.map((it, i) => {
      if (i !== idx) return it
      const merged = { ...it, ...patch }
      if (isDaily && ('qty' in patch || 'unitPrice' in patch)) {
        merged.amount = (Number(merged.qty) || 0) * (Number(merged.unitPrice) || 0)
      }
      return merged
    })
    onItemsChange(next)
  }

  const handleStartEdit = (key, val) => {
    setEditingKey(key)
    setEditVal(val || '')
  }

  const handleFinishEdit = useCallback(() => {
    if (editingKey) {
      onFieldChange(editingKey, editVal)
    }
    setEditingKey(null)
    setEditVal('')
  }, [editingKey, editVal, onFieldChange])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleFinishEdit()
    }
    if (e.key === 'Escape') {
      setEditingKey(null)
    }
  }

  const renderField = (label, fieldKey, displayValue, showIcon = true) => {
    const isEditing = editingKey === fieldKey
    const hoverCls = isInvoice
      ? 'hover:border-amber-300 hover:bg-amber-50/30'
      : 'hover:border-emerald-300 hover:bg-emerald-50/30'
    return (
      <span className="inline-flex items-center gap-1 group relative">
        {isEditing ? (
          <FieldInput
            value={editVal}
            onChange={e => setEditVal(e.target.value)}
            onBlur={handleFinishEdit}
            onKeyDown={handleKeyDown}
            color={c}
          />
        ) : (
          <>
            {showIcon && (
              <svg
                className={`w-3.5 h-3.5 ${isInvoice ? 'text-amber-300' : 'text-emerald-300'} opacity-0 group-hover:opacity-100 transition-opacity shrink-0`}
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
              >
                <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
              </svg>
            )}
            <span
              onClick={() => handleStartEdit(fieldKey, displayValue)}
              className={`cursor-pointer border-b border-dashed border-transparent ${hoverCls} rounded px-1 -mx-1 transition-all`}
              title={`คลิกแก้ไข${label}`}
            >
              {displayValue || (
                <span className="text-neutral-300 italic">คลิกเพื่อกรอก{label}</span>
              )}
            </span>
          </>
        )}
      </span>
    )
  }

  const topBarCls = isInvoice
    ? 'bg-gradient-to-r from-amber-600 to-amber-400'
    : 'bg-gradient-to-r from-emerald-600 to-emerald-400'

  const headerSeparatorCls = isInvoice
    ? 'border-amber-200/60'
    : 'border-emerald-200/60'

  const titleCls = isInvoice ? 'text-amber-800' : 'text-emerald-800'
  const docNumberCls = isInvoice ? 'text-amber-600/80' : 'text-emerald-600/80'
  const titleCls2 = isInvoice ? 'text-amber-700' : 'text-emerald-700'

  const infoBoxCls = isInvoice
    ? 'bg-gradient-to-r from-amber-50/80 to-amber-50/30 border-amber-100/60'
    : 'bg-gradient-to-r from-emerald-50/80 to-emerald-50/30 border-emerald-100/60'

  const infoLabelCls = isInvoice ? 'text-amber-500' : 'text-emerald-500'

  const dashedBoxCls = isInvoice
    ? 'border-amber-200/40 bg-amber-50/10'
    : 'border-emerald-200/40 bg-emerald-50/10'

  const iconCls = isInvoice ? 'text-amber-300/50' : 'text-emerald-300/50'
  const emptyTextCls = isInvoice ? 'text-amber-400/60' : 'text-emerald-400/60'
  const emptySubCls = isInvoice ? 'text-amber-300/50' : 'text-emerald-300/50'

  const totalSeparatorCls = isInvoice
    ? 'border-amber-200/60'
    : 'border-emerald-200/60'

  const totalTextCls = isInvoice ? 'text-amber-700' : 'text-emerald-700'

  const footerCls = isInvoice
    ? 'border-amber-100 text-amber-400'
    : 'border-emerald-100 text-emerald-400'

  return (
    <div className="bg-white mx-auto font-sans text-[13px] text-neutral-700 leading-relaxed" style={{ padding: 40 }}>
      {/* Top accent bar */}
      <div className={`h-1.5 ${topBarCls} rounded-full mb-6`} />

      {/* Header */}
      <div className={`flex justify-between items-start pb-6 mb-6 border-b ${headerSeparatorCls}`}>
        <div className="flex items-center gap-3">
          {settings.logo && <img src={settings.logo} alt="" className="h-16 w-16 object-contain shrink-0" />}
          <div>
            <div className={`text-base font-bold ${titleCls}`}>{settings.dormName || 'หอพัก'}</div>
            <div className="text-[10px] text-neutral-800 mt-0.5">{settings.address}</div>
            <div className="text-[10px] text-neutral-800">โทร {settings.phone}</div>
            {settings.taxId && <div className="text-[10px] text-neutral-800">เลขประจำตัวผู้เสียภาษี {settings.taxId}</div>}
          </div>
        </div>
        <div className="text-right">
          <div className={`text-base font-bold ${titleCls2}`}>{title}</div>
          <div className={`text-[10px] ${docNumberCls} mt-0.5 font-medium`}>
            {renderField('เลขที่เอกสาร', 'docNumber', fields.docNumber)}
          </div>
          <div className="text-[10px] text-neutral-800 mt-0.5">
            {datePicker}
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className={`mb-6 px-4 py-3 ${infoBoxCls} rounded-lg border`}>
        <div className="grid grid-cols-2 gap-y-1.5">
          <div className="flex items-center">
            <span className={`${infoLabelCls} shrink-0`}>
              {isInvoice ? 'ผู้พัก' : 'ได้รับเงินจาก'}
            </span>
            <span className="font-medium text-neutral-800 ml-2">
              {renderField('ชื่อผู้พัก', 'tenant', fields.tenant, false)}
            </span>
          </div>
          <div className="text-right">
            <span className={infoLabelCls}>ห้อง</span>
            <span className="font-medium text-neutral-800 ml-2">
              {lockRoom ? fields.room : <RoomSelect value={fields.room} options={roomOptions} color={c} onChange={handleRoomChange} />}
            </span>
          </div>
          {isDaily ? (
            <>
              <div className="flex items-center">
                <span className={`${infoLabelCls} shrink-0`}>เช็คอิน</span>
                <span className="font-medium text-neutral-800 ml-2">
                  <DatePickerField plain selected={parseThaiDate(fields.checkIn)} placeholder="คลิกเพื่อเลือกวันเช็คอิน"
                    onChange={d => handleStayChange('checkIn', d)} />
                </span>
              </div>
              <div className="text-right">
                <span className={infoLabelCls}>เช็คเอาท์</span>
                <span className="font-medium text-neutral-800 ml-2">
                  <DatePickerField plain selected={parseThaiDate(fields.checkOut)} placeholder="คลิกเพื่อเลือกวันเช็คเอาท์"
                    onChange={d => handleStayChange('checkOut', d)} />
                </span>
              </div>
            </>
          ) : (
            <>
          <div className="flex items-center">
            <span className={`${infoLabelCls} shrink-0`}>เดือน</span>
            <span className="font-medium text-neutral-800 ml-2">
              <span>
                {lockRoom ? formatMonth(fields.month) : (
                  <DatePickerField plain selected={parseYm(fields.month)} placeholder="เลือกเดือน" showMonthPicker
                    onChange={d => d && onFieldChange('month', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)} />
                )}
              </span>
            </span>
          </div>
          <div className="text-right">
            <span className={infoLabelCls}>วันที่</span>
            <span className="font-medium text-neutral-800 ml-2">{datePicker}</span>
          </div>
            </>
          )}
        </div>
      </div>

      {/* Items Table or Empty placeholder */}
      {items && items.length > 0 ? (
        <table className={`w-full mb-3 ${isDaily ? 'table-fixed' : ''}`}>
          {isDaily && (
            <colgroup>
              <col style={{ width: 62 }} />
              <col style={{ width: 150 }} />
              <col />
              <col style={{ width: 70 }} />
              <col style={{ width: 20 }} />
            </colgroup>
          )}
          <thead>
            <tr className={`border-b-2 ${totalSeparatorCls}`}>
              <th className={`text-left pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider`}>รายการ</th>
              <th className={`text-left pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider whitespace-nowrap`}>รายละเอียด</th>
              {isDaily && <th className={`text-center pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider`}>ราคา/หน่วย</th>}
              <th className={`text-right pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider`}>จำนวนเงิน</th>
              <th className="w-6" />
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i} className={`border-b ${isInvoice ? 'border-amber-50' : 'border-emerald-50'}`}>
                <td className="py-1.5 pr-2">
                  <input value={item.desc || ''} onChange={e => updateItem(i, { desc: e.target.value })}
                    placeholder={isDaily && item.isRent ? 'เลขห้อง' : 'ชื่อรายการ'} className={`${cellInputCls} w-full`} />
                </td>
                <td className="py-1.5 pr-2">
                  {isDaily && item.isRent ? (
                    <div className="text-[12px] text-neutral-800 leading-snug whitespace-nowrap">
                      <div>เช็คอิน: {fields.checkIn || '—'}</div>
                      <div>เช็คเอาท์: {fields.checkOut || '—'}</div>
                    </div>
                  ) : (
                    <input value={item.detail || ''} onChange={e => updateItem(i, { detail: e.target.value })}
                      placeholder="รายละเอียด" className={`${cellInputCls} w-full text-[12px]`} />
                  )}
                </td>
                {isDaily && (
                  <td className="py-1.5 pr-2">
                    <div className="flex items-center justify-center gap-0.5">
                      <input type="number" min="0" value={item.unitPrice ?? ''} onChange={e => updateItem(i, { unitPrice: numOrNull(e.target.value) })}
                        placeholder="ราคา" className={`${cellInputCls} w-14 text-right`} />
                      <span className="text-neutral-400">/</span>
                      <input type="number" min="0" value={item.qty ?? ''} onChange={e => updateItem(i, { qty: numOrNull(e.target.value) })}
                        placeholder="0" className={`${cellInputCls} w-8 text-right`} />
                      <input value={item.unit || ''} onChange={e => updateItem(i, { unit: e.target.value })}
                        placeholder="หน่วย" className={`${cellInputCls} w-10 text-[12px]`} />
                    </div>
                  </td>
                )}
                <td className="py-1.5 text-right">
                  {isDaily ? (
                    <span className="font-medium text-neutral-800 inline-block min-w-[70px] pr-1">{(item.amount || 0).toLocaleString()}</span>
                  ) : (
                    <input type="number" min="0" value={item.amount || ''} onChange={e => updateItem(i, { amount: Number(e.target.value) || 0 })}
                      placeholder="0" className={`${cellInputCls} w-24 text-right font-medium`} />
                  )}
                </td>
                <td className="py-1.5 pl-1 text-center">
                  <button type="button" onClick={() => onItemsChange(items.filter((_, idx) => idx !== i))}
                    className="text-neutral-300 hover:text-red-500 transition-colors" title="ลบรายการ">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className={`text-center py-8 border-2 border-dashed ${dashedBoxCls} rounded-xl mb-3`}>
          <p className={`text-sm ${emptyTextCls} font-medium`}>ยังไม่มีรายการ</p>
        </div>
      )}
      <button type="button" onClick={() => onItemsChange([...(items || []), isDaily ? { desc: '', detail: '', qty: null, unit: '', unitPrice: null, amount: 0 } : { desc: '', detail: '', amount: 0 }])}
        className={`mb-6 text-[12px] font-medium px-3 py-1 rounded-lg border border-dashed transition-colors ${
          isInvoice ? 'text-amber-600 border-amber-300 hover:bg-amber-50' : 'text-emerald-600 border-emerald-300 hover:bg-emerald-50'
        }`}>
        + เพิ่มรายการ
      </button>

      {/* Total */}
      <div className={`flex justify-end pb-2 mb-2 border-b ${totalSeparatorCls}`}>
        <div className="flex items-baseline gap-6">
          <span className={`text-sm font-bold ${totalTextCls}`}>รวมทั้งสิ้น</span>
          <span className={`text-base font-bold ${totalTextCls}`}>{itemTotal.toLocaleString()} บาท</span>
        </div>
      </div>

      {/* Payment & Signature Section */}
      <div className="flex gap-6 pt-4">
        <div className="flex-1 space-y-2">
          {isInvoice ? (
            <>
              <div className="text-[12px] text-neutral-500 leading-snug">
                <div className={`font-semibold ${isInvoice ? 'text-amber-700' : 'text-emerald-700'} mb-0.5`}>ช่องทางการชำระเงิน</div>
                <span className="text-neutral-500">พร้อมเพย์ </span><span className="font-semibold text-neutral-700">0902439797</span><br />
                <span className="text-neutral-500">นงลักษณ์ นิพรรัมย์ — ธนาคารกรุงไทย</span>
              </div>
              <div className={`text-[12px] leading-snug pt-2 border-t ${isInvoice ? 'text-amber-600/70 border-amber-100' : 'text-emerald-600/70 border-emerald-100'}`}>
                กำหนดชำระภายในวันที่ 5 ของทุกเดือน<br />
                หากชำระหลังกำหนด คิดค่าปรับวันละ 50 บาท
              </div>
            </>
          ) : itemTotal > 0 ? (
            <div className={`mb-4 px-4 py-2 ${isInvoice ? 'bg-amber-50/50 border-amber-100/40' : 'bg-emerald-50/50 border-emerald-100/40'} rounded-lg border`}>
              <span className={`text-[11px] ${isInvoice ? 'text-amber-600' : 'text-emerald-600'} font-medium`}>จำนวนเงินเป็นตัวอักษร: </span>
              <span className="text-[11px] text-neutral-700">{numberToBahtText(itemTotal)}</span>
            </div>
          ) : null}

          {/* Signature */}
          {isInvoice ? (
            <div className="flex justify-center pt-2">
              <div className="text-center">
                {settings.signature ? (
                  <img src={settings.signature} alt="ลายเซ็น" className="w-28 h-10 object-contain mx-auto mb-0.5" />
                ) : (
                  <div className="border-b border-dotted border-neutral-300 w-40 mb-0.5">&nbsp;</div>
                )}
                <div className="text-[12px] text-neutral-500">ลงชื่อผู้แจ้งหนี้</div>
                <div className="text-[12px] text-neutral-400 mt-0.5">วันที่ {fields.date || '—'}</div>
              </div>
            </div>
          ) : (
            <div className="flex justify-between pt-2">
              <div className="text-center flex flex-col justify-end min-h-[70px]">
                <div className="border-b border-dotted border-neutral-300 w-36 mb-0.5">&nbsp;</div>
                <div className="text-[12px] text-neutral-500">ผู้ชำระเงิน</div>
                <div className="text-[12px] text-neutral-400 mt-0.5">วันที่ {fields.date || '—'}</div>
              </div>
              <div className="text-center flex flex-col justify-end min-h-[70px]">
                {settings.signature ? (
                  <div className="relative inline-block">
                    <img src={settings.signature} alt="ลายเซ็น" className="w-28 h-10 object-contain" />
                    {settings.stamp && <img src={settings.stamp} alt="ตรายาง" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 object-contain opacity-70" />}
                  </div>
                ) : settings.stamp ? (
                  <img src={settings.stamp} alt="ตรายาง" className="w-28 h-28 object-contain mx-auto" />
                ) : (
                  <div className="border-b border-dotted border-neutral-300 w-36 mb-0.5">&nbsp;</div>
                )}
                <div className="text-[12px] text-neutral-500">ผู้รับเงิน</div>
                <div className="text-[12px] text-neutral-400 mt-0.5">วันที่ {fields.date || '—'}</div>
              </div>
            </div>
          )}
        </div>
        {settings.qrCode && (
          <div className="shrink-0 flex flex-col items-center justify-center">
            <div className={`p-2 border-2 border-dashed ${isInvoice ? 'border-amber-200' : 'border-emerald-200'} rounded-xl`}>
              <img src={settings.qrCode} alt="QR" className="w-28 h-28 object-contain" />
            </div>
            <span className={`text-[11px] ${isInvoice ? 'text-amber-400' : 'text-emerald-400'} mt-1`}>สแกนชำระเงิน</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className={`text-center mt-6 pt-4 border-t ${footerCls}`}>
        <p className={`text-[11px] ${isInvoice ? 'text-amber-400' : 'text-emerald-400'}`}>
          {settings.dormName || 'หอพัก'} • โทร {settings.phone}
        </p>
      </div>
    </div>
  )
}

function numberToBahtText(num) {
  if (num === 0) return 'ศูนย์บาทถ้วน'
  const digits = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า']
  const units = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน']

  function convert(n) {
    if (n === 0) return ''
    const s = n.toString()
    let result = ''
    const len = s.length
    for (let i = 0; i < len; i++) {
      const d = parseInt(s[i])
      const pos = len - i - 1
      const unit = units[pos % 6]
      if (d === 0) continue
      if (pos % 6 === 1 && d === 2) {
        result += 'ยี่' + unit
      } else if (pos % 6 === 1 && d === 1) {
        result += 'สิบ'
      } else if (pos % 6 === 0 && d === 1 && len > 1) {
        result += 'เอ็ด'
      } else {
        result += digits[d] + unit
      }
    }
    return result
  }

  const baht = Math.floor(num)
  const satang = Math.round((num - baht) * 100)

  let text = convert(baht) + 'บาท'
  if (satang === 0) text += 'ถ้วน'
  else text += convert(satang) + 'สตางค์'

  return text
}
