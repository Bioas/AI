import { useState } from 'react'
import { useApp } from '../context/AppContext'
import Modal from './ui/modal'
import Button from './ui/button'
import Input from './ui/input'

function SettingFrame({ title, subtitle, icon, onClose, children, onSave, saving }) {
  return (
    <Modal open={true} onClose={onClose}>
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm">{icon}</div>
          <div>
            <h3 className="text-base font-semibold text-neutral-800">{title}</h3>
            {subtitle && <p className="text-xs text-neutral-400">{subtitle}</p>}
          </div>
        </div>
        <div className="space-y-4">{children}</div>
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
          <Button variant="ghost" onClick={onClose} disabled={saving}>ยกเลิก</Button>
          <Button onClick={onSave} disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</Button>
        </div>
      </div>
    </Modal>
  )
}

export function DormInfoModal({ onClose }) {
  const { settings, fetchAll, toast } = useApp()
  const [dormName, setDormName] = useState(settings.dormName || '')
  const [phone, setPhone] = useState(settings.phone || '')
  const [taxId, setTaxId] = useState(settings.taxId || '')
  const [address, setAddress] = useState(settings.address || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const { api } = await import('../lib/api')
      await api('/api/settings', 'POST', { ...settings, dormName, phone, taxId, address })
      await fetchAll(); toast('บันทึกข้อมูลหอพักเรียบร้อย'); onClose()
    } catch (e) { toast(`บันทึกไม่สำเร็จ: ${e.message}`, true) }
    setSaving(false)
  }

  return (
    <SettingFrame title="แก้ไขข้อมูลหอพัก" subtitle="แก้ไขชื่อหอพัก เบอร์โทร เลขประจำตัวผู้เสียภาษี และที่อยู่" icon={<svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><line x1="8" y1="6" x2="10" y2="6"/><line x1="8" y1="10" x2="10" y2="10"/><line x1="14" y1="6" x2="16" y2="6"/><line x1="14" y1="10" x2="16" y2="10"/></svg>} onClose={onClose} onSave={handleSave} saving={saving}>
      <Input label="ชื่อหอพัก" value={dormName} onChange={e => setDormName(e.target.value)} placeholder="ชื่อหอพัก" />
      <Input label="เบอร์โทรศัพท์" value={phone} onChange={e => setPhone(e.target.value)} placeholder="081-234-5678" />
      <Input label="เลขประจำตัวผู้เสียภาษี" value={taxId} onChange={e => setTaxId(e.target.value)} placeholder="1-2345-67890-12-3" />
      <Input label="ที่อยู่" value={address} onChange={e => setAddress(e.target.value)} placeholder="123 ถนนสุขุมวิท กรุงเทพฯ" />
    </SettingFrame>
  )
}

export function LogoModal({ onClose }) {
  const { settings, uploadLogo, removeLogo } = useApp()

  return (
    <Modal open={true} onClose={onClose}>
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg></div>
          <div>
            <h3 className="text-base font-semibold text-neutral-800">จัดการโลโก้</h3>
            <p className="text-xs text-neutral-400">อัปโหลดหรือลบโลโก้หอพัก</p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 p-6 bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
          {settings.logo ? (
            <img src={settings.logo} alt="โลโก้" className="w-24 h-24 object-contain rounded-xl border border-neutral-200 shadow-sm" />
          ) : (
            <div className="w-24 h-24 rounded-xl bg-gradient-to-br from-lime-100 to-lime-50 flex items-center justify-center text-3xl"><svg className="w-3.5 h-3.5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></div>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => document.getElementById('modalLogoInput')?.click()}>อัปโหลดรูป</Button>
            <Button variant="danger" size="sm" onClick={() => { removeLogo(); onClose() }}>ลบโลโก้</Button>
          </div>
          <input type="file" id="modalLogoInput" accept="image/*" style={{ display: 'none' }} onChange={e => { uploadLogo(e); onClose() }} />
          <p className="text-xs text-neutral-400">รองรับ PNG, JPG ขนาดไม่เกิน 2MB</p>
        </div>
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
          <Button variant="ghost" onClick={onClose}>ปิด</Button>
        </div>
      </div>
    </Modal>
  )
}

export function RatesModal({ onClose }) {
  const { settings, fetchAll, toast } = useApp()
  const [rateElec, setRateElec] = useState(settings.rateElec?.toString() || '7')
  const [rateWater, setRateWater] = useState(settings.rateWater?.toString() || '20')
  const [waterFlatEnabled, setWaterFlatEnabled] = useState(settings.waterFlatEnabled !== false)
  const [waterFlatCap, setWaterFlatCap] = useState(settings.waterFlatCap?.toString() || '4')
  const [waterFlatFee, setWaterFlatFee] = useState(settings.waterFlatFee?.toString() || '150')
  const [commonFee, setCommonFee] = useState(settings.commonFee?.toString() || '0')
  const [internetFee, setInternetFee] = useState(settings.internetFee?.toString() || '0')
  const [extraBedRate, setExtraBedRate] = useState(settings.extraBedRate?.toString() || '200')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const { api } = await import('../lib/api')
      await api('/api/settings', 'POST', { ...settings, rateElec: parseFloat(rateElec) || 7, rateWater: parseFloat(rateWater) || 20, waterFlatEnabled, waterFlatCap: waterFlatCap === '' ? 4 : parseFloat(waterFlatCap), waterFlatFee: waterFlatFee === '' ? 150 : parseFloat(waterFlatFee), commonFee: parseFloat(commonFee) || 0, internetFee: parseFloat(internetFee) || 0, extraBedRate: parseFloat(extraBedRate) || 200 })
      await fetchAll(); toast('บันทึกอัตราค่าใช้จ่ายเรียบร้อย'); onClose()
    } catch (e) { toast(`บันทึกไม่สำเร็จ: ${e.message}`, true) }
    setSaving(false)
  }

  return (
    <SettingFrame title="แก้ไขอัตราค่าใช้จ่าย" subtitle="แก้ไขอัตราค่าไฟ ค่าน้ำ ค่าส่วนกลาง และค่าอินเทอร์เน็ต" icon={<svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v12"/><path d="M9 9.5c0-1 1.5-1.5 3-1.5s3 .5 3 1.5"/><path d="M9 14.5c0 1 1.5 1.5 3 1.5s3-.5 3-1.5"/></svg>} onClose={onClose} onSave={handleSave} saving={saving}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="ค่าไฟ (บาท/หน่วย)" type="number" value={rateElec} onChange={e => setRateElec(e.target.value)} />
        <Input label="ค่าน้ำ (บาท/หน่วย)" type="number" value={rateWater} onChange={e => setRateWater(e.target.value)} />
        <Input label="ค่าส่วนกลาง (บาท/เดือน)" type="number" value={commonFee} onChange={e => setCommonFee(e.target.value)} />
        <Input label="ค่าอินเทอร์เน็ต (บาท/เดือน)" type="number" value={internetFee} onChange={e => setInternetFee(e.target.value)} />
        <Input label="ค่าเตียงเสริม (บาท/เตียง)" type="number" value={extraBedRate} onChange={e => setExtraBedRate(e.target.value)} />
      </div>

      <div className="pt-4 mt-4 border-t border-neutral-100">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-neutral-800">ระบบเหมาจ่ายค่าน้ำ</h4>
            <p className="text-xs text-neutral-400 mt-0.5">เมื่อเปิดใช้งาน หน่วย 0–{waterFlatCap === '' ? 4 : waterFlatCap} คิดเหมาจ่าย {waterFlatFee === '' ? 150 : waterFlatFee} บาท เกินกว่านั้นคิดตามอัตรา</p>
          </div>
          <button
            type="button"
            onClick={() => setWaterFlatEnabled(v => !v)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${waterFlatEnabled ? 'bg-lime-500' : 'bg-neutral-300'}`}
            role="switch"
            aria-checked={waterFlatEnabled}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${waterFlatEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>
        {waterFlatEnabled && (
          <div className="grid grid-cols-2 gap-4">
            <Input label="เพดานเหมาจ่าย (หน่วย)" type="number" min="1" value={waterFlatCap} onChange={e => setWaterFlatCap(e.target.value)} placeholder="4" />
            <Input label="ค่าเหมาจ่าย (บาท)" type="number" value={waterFlatFee} onChange={e => setWaterFlatFee(e.target.value)} placeholder="150" />
          </div>
        )}
      </div>
    </SettingFrame>
  )
}

export function QrModal({ onClose }) {
  const { settings, uploadQr, removeQr } = useApp()

  return (
    <Modal open={true} onClose={onClose}>
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg></div>
          <div>
            <h3 className="text-base font-semibold text-neutral-800">จัดการ QR Code</h3>
            <p className="text-xs text-neutral-400">อัปโหลด QR Code สำหรับชำระเงิน</p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 p-6 bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
          {settings.qrCode ? (
            <img src={settings.qrCode} alt="QR Code" className="w-32 h-32 object-contain rounded-xl border border-neutral-200 shadow-sm" />
          ) : (
            <div className="w-32 h-32 rounded-xl bg-gradient-to-br from-lime-100 to-lime-50 flex items-center justify-center text-3xl border border-dashed border-lime-200"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg></div>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => document.getElementById('modalQrInput')?.click()}>อัปโหลด QR Code</Button>
            <Button variant="danger" size="sm" onClick={() => { removeQr(); onClose() }}>ลบ QR Code</Button>
          </div>
          <input type="file" id="modalQrInput" accept="image/*" style={{ display: 'none' }} onChange={e => { uploadQr(e); onClose() }} />
          <p className="text-xs text-neutral-400">รองรับ PNG, JPG ขนาดไม่เกิน 2MB</p>
        </div>
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
          <Button variant="ghost" onClick={onClose}>ปิด</Button>
        </div>
      </div>
    </Modal>
  )
}

export function SignatureModal({ onClose }) {
  const { settings, uploadSignature, removeSignature } = useApp()

  return (
    <Modal open={true} onClose={onClose}>
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></div>
          <div>
            <h3 className="text-base font-semibold text-neutral-800">จัดการลายเซ็น</h3>
            <p className="text-xs text-neutral-400">อัปโหลดหรือลบลายเซ็นในใบแจ้งหนี้</p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 p-6 bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
          {settings.signature ? (
            <img src={settings.signature} alt="ลายเซ็น" className="w-32 h-16 object-contain rounded-lg border border-neutral-200 shadow-sm" />
          ) : (
            <div className="w-32 h-16 rounded-lg bg-gradient-to-br from-lime-100 to-lime-50 flex items-center justify-center text-3xl border border-dashed border-lime-200"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></div>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => document.getElementById('modalSignatureInput')?.click()}>อัปโหลดลายเซ็น</Button>
            <Button variant="danger" size="sm" onClick={() => { removeSignature(); onClose() }}>ลบลายเซ็น</Button>
          </div>
          <input type="file" id="modalSignatureInput" accept="image/*" style={{ display: 'none' }} onChange={e => { uploadSignature(e); onClose() }} />
          <p className="text-xs text-neutral-400">รองรับ PNG, JPG ขนาดไม่เกิน 2MB</p>
        </div>
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
          <Button variant="ghost" onClick={onClose}>ปิด</Button>
        </div>
      </div>
    </Modal>
  )
}

export function StampModal({ onClose }) {
  const { settings, uploadStamp, removeStamp } = useApp()

  return (
    <Modal open={true} onClose={onClose}>
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="12" r="6"/></svg></div>
          <div>
            <h3 className="text-base font-semibold text-neutral-800">จัดการตรายาง</h3>
            <p className="text-xs text-neutral-400">อัปโหลดตรายางสำหรับใบเสร็จรับเงิน</p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 p-6 bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
          {settings.stamp ? (
            <img src={settings.stamp} alt="ตรายาง" className="w-32 h-32 object-contain rounded-lg border border-neutral-200 shadow-sm" />
          ) : (
            <div className="w-32 h-32 rounded-xl bg-gradient-to-br from-lime-100 to-lime-50 flex items-center justify-center text-4xl border border-dashed border-lime-200"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="12" r="6"/></svg></div>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => document.getElementById('modalStampInput')?.click()}>อัปโหลดตรายาง</Button>
            <Button variant="danger" size="sm" onClick={() => { removeStamp(); onClose() }}>ลบตรายาง</Button>
          </div>
          <input type="file" id="modalStampInput" accept="image/*" style={{ display: 'none' }} onChange={e => { uploadStamp(e); onClose() }} />
          <p className="text-xs text-neutral-400">รองรับ PNG, JPG ขนาดไม่เกิน 2MB</p>
        </div>
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
          <Button variant="ghost" onClick={onClose}>ปิด</Button>
        </div>
      </div>
    </Modal>
  )
}

export function LineModal({ onClose }) {
  const { settings, fetchAll, toast, sendLineMsg } = useApp()
  const [token, setToken] = useState(settings.channelToken || '')
  const [secret, setSecret] = useState(settings.channelSecret || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const { api } = await import('../lib/api')
      await api('/api/settings', 'POST', { ...settings, channelToken: token, channelSecret: secret })
      await fetchAll(); toast('บันทึก LINE Token เรียบร้อย'); onClose()
    } catch (e) { toast(`บันทึกไม่สำเร็จ: ${e.message}`, true) }
    setSaving(false)
  }

  return (
    <Modal open={true} onClose={onClose} maxWidth="max-w-md">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-neutral-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-400 to-lime-500 flex items-center justify-center text-neutral-900 text-base shadow-sm"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg></div>
          <div>
            <h3 className="text-base font-semibold text-neutral-800">ตั้งค่า LINE Messaging</h3>
            <p className="text-xs text-neutral-400">ส่งใบแจ้งหนี้ให้ผู้พักผ่าน LINE</p>
          </div>
        </div>
        <div className="bg-lime-50 border border-lime-200 rounded-xl p-4 mb-5 text-xs text-lime-800 leading-relaxed">
          <strong>วิธีตั้งค่า:</strong> ไปที่ LINE Developers Console → สร้าง Channel → เปิด Messaging API → คัดลอก Channel Access Token → วางด้านล่าง
        </div>
        <Input label="Channel Access Token" type="text" placeholder="วาง Token ที่นี่..." value={token} onChange={e => setToken(e.target.value)} />
        <Input label="Channel Secret" type="text" placeholder="วาง Secret ที่นี่ (สำหรับ Webhook)..." value={secret} onChange={e => setSecret(e.target.value)} />
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={async () => {
            const uid = prompt('กรอก LINE User ID (ขึ้นต้นด้วย U):')
            if (!uid || !uid.startsWith('U')) { toast('User ID ไม่ถูกต้อง', true); return }
            await sendLineMsg(uid, `<svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 22h16"/><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="6" y1="7" x2="18" y2="7"/></svg> ข้อความทดสอบ\nเวลา: ${new Date().toLocaleString('th-TH')}\n<svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> ระบบพร้อมใช้งาน!`)
          }}><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 22h16"/><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="6" y1="7" x2="18" y2="7"/></svg> ทดสอบส่งข้อความ</Button>
        </div>
        <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
          <Button variant="ghost" onClick={onClose} disabled={saving}>ยกเลิก</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</Button>
        </div>
      </div>
    </Modal>
  )
}
