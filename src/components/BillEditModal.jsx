import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import { getBillItems, billFieldsFromItems, formatThaiShortDate } from '../lib/bill'
import EditableBillPreview, { parseThaiDate } from './EditableBillPreview'
import PreviewWrapper from './ui/preview-wrapper'
import Modal from './ui/modal'

const toIso = (str) => {
  const d = parseThaiDate(str)
  return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : ''
}

// แก้ไขเอกสารที่บันทึกไว้แล้ว — inv คือข้อมูลชุดเดียวกับที่ส่งให้ตัวอย่างบิล
export default function BillEditModal({ inv, isDaily, type, onClose }) {
  const { settings, fetchAll, toast } = useApp()
  const [initial] = useState(() => ({
    docNumber: inv.docNumber,
    date: inv.docDate || formatThaiShortDate(new Date()),
    tenant: (inv.tenantType === 'company' && inv.companyName) || inv.tenant,
    room: inv.room,
    month: inv.month.slice(0, 7),
    checkIn: formatThaiShortDate(inv.moveInDate),
    checkOut: formatThaiShortDate(inv.moveOutDate),
  }))
  const [fields, setFields] = useState(initial)
  const [items, setItems] = useState(() => getBillItems(inv, isDaily, settings).map(i => ({ ...i })))
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!fields.tenant) { toast('กรุณากรอกชื่อผู้พัก', true); return }
    setSaving(true)
    try {
      await api('/api/invoices', 'PUT', {
        id: inv._id,
        ...billFieldsFromItems(items, isDaily),
        ...(inv.tenantType === 'company' ? { companyName: fields.tenant } : { tenantName: fields.tenant }),
        ...(fields.date !== initial.date ? { docDate: fields.date } : {}),
        ...(fields.docNumber !== initial.docNumber ? { [type === 'receipt' ? 'receiptNo' : 'docNo']: fields.docNumber } : {}),
        ...(fields.checkIn !== initial.checkIn ? { moveInDate: toIso(fields.checkIn) } : {}),
        ...(fields.checkOut !== initial.checkOut ? { moveOutDate: toIso(fields.checkOut) } : {}),
      })
      await fetchAll()
      toast('บันทึกการแก้ไขเรียบร้อย')
      onClose()
    } catch (e) {
      toast(`บันทึกไม่สำเร็จ: ${e.message}`, true)
      setSaving(false)
    }
  }

  return (
    <Modal open={true} onClose={onClose} maxWidth="max-w-3xl">
      <div className="p-6">
        <h3 className={`text-base font-semibold mb-4 ${type === 'invoice' ? 'text-amber-700' : 'text-emerald-700'}`}>
          {type === 'invoice' ? 'ใบแจ้งหนี้' : 'ใบเสร็จรับเงิน'} — แก้ไขข้อมูล
        </h3>
        <PreviewWrapper>
          <EditableBillPreview
            type={type}
            isDaily={isDaily}
            fields={fields}
            items={items}
            lockRoom
            onFieldChange={(key, value) => setFields(prev => ({ ...prev, [key]: value }))}
            onItemsChange={setItems}
          />
        </PreviewWrapper>
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
          <button onClick={onClose} disabled={saving}
            className="h-9 px-4 rounded-xl text-sm font-medium text-neutral-600 bg-neutral-100 hover:bg-neutral-200 transition-colors">ปิด</button>
          <button onClick={handleSave} disabled={saving}
            className="h-9 px-6 rounded-xl text-sm font-semibold text-white bg-lime-500 hover:bg-lime-600 transition-colors disabled:opacity-50">
            {saving ? 'กำลังบันทึก...' : 'บันทึก'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
