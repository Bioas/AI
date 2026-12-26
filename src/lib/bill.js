// รายการในบิล — ใช้ร่วมกันทั้งตัวอย่างบิล ตัวแก้ไข และการส่ง LINE เพื่อให้ยอดตรงกันทุกที่
import { THAI_SHORT_MONTHS, waterFlatDetail } from './constants'

export function formatThaiShortDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (isNaN(d)) return ''
  return `${d.getDate()} ${THAI_SHORT_MONTHS[d.getMonth() + 1]} ${d.getFullYear() + 543}`
}

// บิลที่บันทึกรายการไว้แล้วใช้รายการนั้น ที่เหลือสร้างจากตัวเลขที่ระบบคำนวณ
export function getBillItems(inv, isDaily, settings) {
  if (inv.items?.length) return inv.items

  // บิลที่บันทึกแล้วยึดค่าที่บันทึกไว้ บิลที่ยังไม่บันทึกยึดค่าจากการตั้งค่า
  const commonFee = Number((inv._saved ? inv.commonFee : settings.commonFee) || 0)
  const internetFee = Number((inv._saved ? inv.internetFee : isDaily ? 0 : settings.internetFee) || 0)
  const elec = { kind: 'elec', desc: 'ค่าไฟฟ้า', detail: `${inv.elecUnits} หน่วย × ${inv.rateElec} บาท`, amount: Number(inv.elecCost) || 0 }
  const water = { kind: 'water', desc: 'ค่าน้ำประปา', detail: waterFlatDetail(inv.waterUnits, inv.rateWater, settings), amount: Number(inv.waterCost) || 0 }
  const fees = [
    ...(commonFee > 0 ? [{ kind: 'common', desc: 'ค่าส่วนกลาง', detail: '', amount: commonFee }] : []),
    ...(internetFee > 0 ? [{ kind: 'internet', desc: 'ค่าอินเทอร์เน็ต', detail: '', amount: internetFee }] : []),
  ]

  if (!isDaily) {
    return [
      { kind: 'rent', desc: 'ค่าเช่าห้อง', detail: `ห้อง ${inv.room}`, amount: Number(inv.rent) || 0 },
      elec, water, ...fees,
    ]
  }

  const nights = inv.days || 1
  const row = (kind, desc, detail, qty, unit, amount) => ({ kind, desc, detail, qty, unit, unitPrice: amount / qty, amount })
  return [
    { ...row('rent', inv.room, '', nights, 'คืน', Number(inv.rent) || 0), isRent: true },
    ...(inv.extraBed > 0 ? [row('bed', 'เตียงเสริม', `${inv.extraBed} เตียง`, inv.extraBed, 'เตียง', Number(inv.extraBedCost) || 0)] : []),
    ...(inv.discount > 0 ? [row('discount', 'ส่วนลด', '', 1, '', -inv.discount)] : []),
    // รายวันแสดงค่าไฟ/น้ำ/ค่าบริการเฉพาะเมื่อมียอด
    ...[elec, water, ...fees].filter(i => i.amount > 0).map(i => ({ ...i, qty: 1, unit: '', unitPrice: i.amount })),
  ]
}

const KINDS = [
  ['rent', 'ค่าเช่า'], ['elec', 'ค่าไฟ'], ['water', 'ค่าน้ำ'], ['common', 'ส่วนกลาง'],
  ['internet', 'อินเทอร์เน็ต'], ['bed', 'เตียงเสริม'], ['discount', 'ส่วนลด'],
]

// แปลงรายการกลับเป็นช่องตัวเลขของบิล (ใช้แสดงในตารางและรายงาน) พร้อมเก็บรายการเต็มไว้
export function billFieldsFromItems(rawItems, isDaily) {
  const items = rawItems
    .filter(i => i.desc || i.amount)
    .map(i => ({ ...i, kind: i.isRent ? 'rent' : i.kind || KINDS.find(([, word]) => (i.desc || '').includes(word))?.[0] || 'other' }))
  const of = (kind) => items.filter(i => i.kind === kind)
  const sum = (kind) => of(kind).reduce((s, i) => s + (Number(i.amount) || 0), 0)
  const units = (kind) => {
    const m = /^([\d,.]+)\s*หน่วย/.exec(of(kind)[0]?.detail || '')
    return m ? Number(m[1].replace(/,/g, '')) : null
  }
  const elecUnits = units('elec')
  const waterUnits = units('water')
  return {
    items,
    rent: sum('rent'),
    elecCost: sum('elec'),
    waterCost: sum('water'),
    commonFee: sum('common'),
    internetFee: sum('internet'),
    ...(elecUnits !== null ? { elecUnits } : {}),
    ...(waterUnits !== null ? { waterUnits } : {}),
    ...(isDaily ? {
      days: Number(of('rent')[0]?.qty) || 0,
      extraBed: of('bed').reduce((s, i) => s + (Number(i.qty) || 1), 0),
      extraBedCost: sum('bed'),
      discount: Math.abs(sum('discount')),
    } : {}),
    total: items.reduce((s, i) => s + (Number(i.amount) || 0), 0),
  }
}
