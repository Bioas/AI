import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import { scanIdCard, isValidThaiId } from '../lib/idcard'
import { THAI_SHORT_MONTHS } from '../lib/constants'
import Modal from './ui/modal'
import Select from './ui/select'

const inputCls = 'w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm text-neutral-800 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-100'
const labelCls = 'block text-xs font-medium text-neutral-600 mb-1'

export default function IdScanModal({ resident, onClose }) {
  const { invoices, fetchAll, toast } = useApp()
  const [form, setForm] = useState(() => {
    const [y = '', m = '', d = ''] = (resident.birthDate || '').split('-')
    return { name: resident.name || '', idCard: resident.idCard || '', address: resident.address || '', y, m, d }
  })
  const [progress, setProgress] = useState(null) // null = ไม่ได้สแกนอยู่
  const [saving, setSaving] = useState(false)
  const set = (patch) => setForm(prev => ({ ...prev, ...patch }))

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setProgress(0)
    try {
      const found = await scanIdCard(file, setProgress)
      const [y, m, d] = found.birthDate.split('-')
      // ช่องที่อ่านไม่ได้คงค่าเดิมไว้
      set({
        ...(found.name ? { name: found.name } : {}),
        ...(found.idCard ? { idCard: found.idCard } : {}),
        ...(found.address ? { address: found.address } : {}),
        ...(found.birthDate ? { y, m, d } : {}),
      })
      const read = [found.name, found.idCard, found.birthDate, found.address].filter(Boolean).length
      toast(read ? `อ่านได้ ${read} จาก 4 ช่อง กรุณาตรวจสอบก่อนบันทึก` : 'อ่านข้อมูลจากรูปไม่ได้ ลองถ่ายให้ชัดและเต็มกรอบ', !read)
    } catch (err) {
      toast(`สแกนไม่สำเร็จ: ${err.message}`, true)
    }
    setProgress(null)
  }

  const handleSave = async () => {
    const name = form.name.trim()
    if (!name) { toast('กรุณากรอกชื่อ-นามสกุล', true); return }
    const idCard = form.idCard.replace(/\D/g, '')
    if (idCard && idCard.length !== 13) { toast('เลขบัตรประชาชนต้องมี 13 หลัก', true); return }
    const dateParts = [form.y, form.m, form.d].filter(Boolean).length
    if (dateParts > 0 && dateParts < 3) { toast('กรุณาเลือกวันเดือนปีเกิดให้ครบ', true); return }
    setSaving(true)
    try {
      await api('/api/residents', 'PUT', {
        ...resident,
        name, idCard,
        birthDate: dateParts === 3 ? `${form.y}-${form.m}-${form.d}` : '',
        address: form.address.trim(),
      })
      // เอกสารที่ยังไม่ชำระของการจองนี้ใช้ชื่อใหม่ตาม
      if (name !== resident.name) {
        for (const doc of invoices.filter(x => x.residentId === resident.id && !x.paid)) {
          await api('/api/invoices', 'PUT', { id: doc.id, tenantName: name })
        }
      }
      await fetchAll()
      toast('บันทึกข้อมูลผู้พักแล้ว')
      onClose()
    } catch (e) {
      toast(`บันทึกไม่สำเร็จ: ${e.message}`, true)
      setSaving(false)
    }
  }

  const thisYear = new Date().getFullYear()
  const pad = (n) => String(n).padStart(2, '0')
  const idWarning = form.idCard.length === 13 && !isValidThaiId(form.idCard)

  return (
    <Modal open={true} onClose={onClose}>
      <div className="p-4 sm:p-6">
        <h3 className="text-base font-semibold text-neutral-800 mb-1">ข้อมูลบัตรประชาชน</h3>
        <p className="text-xs text-neutral-400 mb-4">รูปถูกอ่านในเครื่องนี้เท่านั้น ไม่ถูกอัปโหลดหรือบันทึก</p>

        <label className={`flex flex-col items-center gap-2 p-5 mb-4 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 transition-colors ${progress === null ? 'cursor-pointer hover:bg-emerald-50' : 'opacity-70'}`}>
          <svg className="w-8 h-8 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          <span className="text-sm font-bold text-emerald-800">
            {progress === null ? 'ถ่ายรูป / เลือกรูปบัตรประชาชน' : `กำลังอ่านบัตร... ${Math.round(progress * 100)}%`}
          </span>
          <span className="text-[11px] text-neutral-500">ถ่ายตรงๆ ให้บัตรเต็มกรอบ ไม่มีแสงสะท้อน</span>
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={handleFile} disabled={progress !== null} />
        </label>

        <div className="space-y-3">
          <div>
            <label className={labelCls}>ชื่อ-นามสกุล</label>
            <input className={inputCls} value={form.name} onChange={e => set({ name: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>วันเดือนปีเกิด (พ.ศ.)</label>
            <div className="grid grid-cols-3 gap-2">
              <Select value={form.d} onChange={d => set({ d })} placeholder="วัน"
                options={Array.from({ length: 31 }, (_, i) => ({ value: pad(i + 1), label: String(i + 1) }))} />
              <Select value={form.m} onChange={m => set({ m })} placeholder="เดือน"
                options={THAI_SHORT_MONTHS.slice(1).map((label, i) => ({ value: pad(i + 1), label }))} />
              <Select value={form.y} onChange={y => set({ y })} placeholder="ปี" searchable
                options={Array.from({ length: 100 }, (_, i) => ({ value: String(thisYear - i), label: String(thisYear - i + 543) }))} />
            </div>
          </div>
          <div>
            <label className={labelCls}>เลขบัตรประชาชน</label>
            <input className={inputCls} inputMode="numeric" maxLength={13} value={form.idCard}
              onChange={e => set({ idCard: e.target.value.replace(/\D/g, '') })} />
            {idWarning && <p className="text-xs text-rose-500 mt-1">เลขตรวจสอบไม่ถูกต้อง กรุณาเทียบกับบัตรอีกครั้ง</p>}
          </div>
          <div>
            <label className={labelCls}>ที่อยู่</label>
            <textarea className={`${inputCls} h-20 py-2 resize-none`} value={form.address}
              onChange={e => set({ address: e.target.value })} placeholder="บ้านเลขที่ หมู่ ต. อ. จ." />
          </div>
        </div>

        <div className="flex gap-3 justify-end mt-5 pt-4 border-t border-neutral-100">
          <button onClick={onClose} disabled={saving}
            className="h-10 px-5 rounded-xl text-sm font-medium text-neutral-500 hover:bg-neutral-100">ยกเลิก</button>
          <button onClick={handleSave} disabled={saving || progress !== null}
            className="h-10 px-5 rounded-xl text-sm font-semibold text-white bg-lime-500 hover:bg-lime-600 disabled:opacity-50">
            {saving ? 'กำลังบันทึก...' : 'บันทึก'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
