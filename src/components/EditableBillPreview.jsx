import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { formatMonth } from '../lib/constants'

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

export default function EditableBillPreview({ type, isDaily, fields, items, onFieldChange, onItemsChange }) {
  const { settings } = useApp()
  const [editingKey, setEditingKey] = useState(null)
  const [editVal, setEditVal] = useState('')

  const isInvoice = type === 'invoice'
  const c = isInvoice ? 'amber' : 'emerald'
  const title = isInvoice ? 'ใบแจ้งหนี้' : 'ใบเสร็จรับเงิน'

  const itemTotal = useMemo(() => (items || []).reduce((s, i) => s + i.amount, 0), [items])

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
            {renderField('วันที่', 'date', fields.date)}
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
              {renderField('ห้อง', 'room', fields.room, false)}
            </span>
          </div>
          <div className="flex items-center">
            <span className={`${infoLabelCls} shrink-0`}>เดือน</span>
            <span className="font-medium text-neutral-800 ml-2">
              {renderField('เดือน', 'month', fields.month ? formatMonth(fields.month) : '', false)}
            </span>
          </div>
          <div className="text-right">
            <span className={infoLabelCls}>วันที่</span>
            <span className="font-medium text-neutral-800 ml-2">{fields.date || '—'}</span>
          </div>
        </div>
      </div>

      {/* Items Table or Empty placeholder */}
      {items && items.length > 0 ? (
        <table className="w-full mb-6">
          <thead>
            <tr className={`border-b-2 ${totalSeparatorCls}`}>
              <th className={`text-left pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider`}>รายการ</th>
              <th className={`text-left pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider`}>รายละเอียด</th>
              {isDaily && <th className={`text-right pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider`}>ราคา/หน่วย</th>}
              <th className={`text-right pb-2 font-semibold text-[12px] ${totalTextCls} uppercase tracking-wider`}>จำนวนเงิน</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => {
              const amtKey = `item-${i}-amount`
              const editingAmt = editingKey === amtKey
              return (
              <tr key={i} className={`border-b ${isInvoice ? 'border-amber-50' : 'border-emerald-50'}`}>
                <td className="py-2 pr-2 text-neutral-800">{item.desc}</td>
                <td className="py-2 pr-2 text-[12px] text-neutral-400">{item.detail}</td>
                {isDaily && (
                  <td className="py-2 pr-3 text-right text-[12px] text-neutral-500">
                    {item.unitPrice != null ? `${item.unitPrice.toLocaleString()}${item.unit ? `/${item.unit}` : ''}` : '—'}
                  </td>
                )}
                <td className="py-2 text-right font-medium text-neutral-800">
                  {editingAmt ? (
                    <input
                      value={editVal}
                      onChange={e => setEditVal(e.target.value)}
                      onBlur={() => {
                        if (editingKey && onItemsChange) {
                          const idx = parseInt(editingKey.replace('item-', '').replace('-amount', ''))
                          const newItems = [...items]
                          newItems[idx] = { ...newItems[idx], amount: Number(editVal) || 0 }
                          onItemsChange(newItems)
                        }
                        setEditingKey(null)
                        setEditVal('')
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          e.target.blur()
                        }
                        if (e.key === 'Escape') {
                          setEditingKey(null)
                        }
                      }}
                      className={`w-20 px-1.5 py-0.5 border-b-2 outline-none text-sm font-medium text-neutral-800 text-right rounded-sm ${
                        isInvoice ? 'border-amber-400 bg-amber-50/40' : 'border-emerald-400 bg-emerald-50/40'
                      }`}
                      autoFocus
                    />
                  ) : (
                    <span
                      onClick={() => { setEditingKey(amtKey); setEditVal(String(item.amount)) }}
                      className={`cursor-pointer border-b border-dashed border-transparent rounded px-1 -mx-1 transition-all ${
                        isInvoice ? 'hover:border-amber-300 hover:bg-amber-50/30' : 'hover:border-emerald-300 hover:bg-emerald-50/30'
                      }`}
                      title="คลิกแก้ไขจำนวนเงิน"
                    >
                      {item.amount.toLocaleString()}
                    </span>
                  )}
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      ) : (
        <div className={`text-center py-12 border-2 border-dashed ${dashedBoxCls} rounded-xl`}>
          <svg className={`w-12 h-12 mx-auto mb-3 ${iconCls}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          <p className={`text-sm ${emptyTextCls} font-medium`}>กรุณากรอกข้อมูลหลักก่อน</p>
          <p className={`text-[11px] ${emptySubCls} mt-1`}>รายการค่าใช้จ่ายจะถูกเพิ่มในภายหลัง</p>
        </div>
      )}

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
