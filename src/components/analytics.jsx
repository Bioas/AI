import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { findProvince } from '../lib/provinces'
import { formatMonth } from '../lib/constants'
import { getCurrentMonth } from '../lib/api'
import PageHeader from './ui/page-header'
import Card, { CardContent } from './ui/card'
import DatePickerField from './ui/datepicker'

// กราฟทุกตัวเป็นข้อมูลชุดเดียว จึงใช้สีเดียว ส่วน "ไม่ระบุ" เป็นสีเทา
const BLUE = '#2a78d6'
const GRAY = '#c3c2b7'
const UNKNOWN = 'ไม่ระบุ'
const AGE_BANDS = [['ต่ำกว่า 20 ปี', 0, 19], ['20-24 ปี', 20, 24], ['25-34 ปี', 25, 34], ['35-44 ปี', 35, 44], ['45-54 ปี', 45, 54], ['55 ปีขึ้นไป', 55, 200]]

const percent = (n, total) => (total ? Math.round((n / total) * 100) : 0)

function ageAt(birthDate, on) {
  if (!birthDate || !on) return null
  const b = new Date(birthDate), d = new Date(on)
  const age = d.getFullYear() - b.getFullYear() - (d < new Date(d.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0)
  return age >= 0 && age < 120 ? age : null
}

function countBy(list, key) {
  const map = new Map()
  for (const item of list) map.set(key(item), (map.get(key(item)) || 0) + 1)
  return map
}

function Panel({ title, children, className = '' }) {
  return (
    <Card className={className}>
      <CardContent className="pt-5">
        <h3 className="text-sm font-semibold text-neutral-800 mb-4">{title}</h3>
        {children}
      </CardContent>
    </Card>
  )
}

function Bars({ rows, total }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <div className="space-y-1.5">
      {rows.map(r => (
        <div key={r.label} className="group flex items-center gap-2 text-xs" title={`${r.label}: ${r.value} คน (${percent(r.value, total)}%)`}>
          <span className="w-24 shrink-0 text-right text-neutral-600 truncate">{r.label}</span>
          <div className="flex-1 flex items-center gap-2 border-l border-neutral-200 py-0.5">
            <div className="h-5 rounded-r group-hover:opacity-75" style={{ width: `${(r.value / max) * 75}%`, background: r.label === UNKNOWN ? GRAY : BLUE }} />
            <span className="text-neutral-800 font-semibold whitespace-nowrap">{r.value} <span className="font-normal text-neutral-400">({percent(r.value, total)}%)</span></span>
          </div>
        </div>
      ))}
    </div>
  )
}

function Columns({ rows, total }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <div className="flex items-end gap-4 h-44 border-b border-neutral-200">
      {rows.map(r => (
        <div key={r.label} className="group flex-1 flex flex-col items-center justify-end h-full relative pb-0" title={`${r.label}: ${r.value} รายการ (${percent(r.value, total)}%)`}>
          <span className="text-[11px] font-semibold text-neutral-800 mb-1 whitespace-nowrap">{r.value} <span className="font-normal text-neutral-400">({percent(r.value, total)}%)</span></span>
          <div className="w-full max-w-[48px] rounded-t group-hover:opacity-75" style={{ height: `${(r.value / max) * 80}%`, background: BLUE }} />
          <span className="absolute -bottom-6 text-xs text-neutral-600">{r.label}</span>
        </div>
      ))}
    </div>
  )
}

function Donut({ share, label }) {
  const c = 2 * Math.PI * 40
  return (
    <svg viewBox="0 0 100 100" className="w-40 h-40 mx-auto" role="img" aria-label={`${label} ${share}%`}>
      <circle cx="50" cy="50" r="40" fill="none" stroke={GRAY} strokeWidth="14" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={BLUE} strokeWidth="14" strokeDasharray={`${(share / 100) * c} ${c}`} transform="rotate(-90 50 50)" />
      <text x="50" y="49" textAnchor="middle" className="fill-neutral-800" style={{ fontSize: 15, fontWeight: 700 }}>{share}%</text>
      <text x="50" y="62" textAnchor="middle" className="fill-neutral-500" style={{ fontSize: 8 }}>{label.replace('ภาค', '')}</text>
    </svg>
  )
}

export default function Analytics() {
  const { residents } = useApp()
  const [scope, setScope] = useState('month')
  const [month, setMonth] = useState(getCurrentMonth())

  const stats = useMemo(() => {
    const bookings = residents
      .filter(r => (r.rentalType === 'daily' || r.rentalType === 'รายวัน') && r.moveInDate)
      .filter(r => scope === 'all' || r.moveInDate.slice(0, 7) === month)

    // คนเดียวกันจองหลายครั้งนับเป็น 1 คน (ดูจากเลขบัตร ถ้าไม่มีดูชื่อ+เบอร์)
    const people = new Map()
    for (const r of bookings) {
      const key = r.idCard || `${r.name}|${r.phone || ''}`
      const prev = people.get(key) || {}
      people.set(key, {
        age: prev.age ?? ageAt(r.birthDate, r.moveInDate),
        province: prev.province || findProvince(r.address),
      })
    }
    const guests = [...people.values()]

    const nights = bookings
      .filter(r => r.moveOutDate)
      .map(r => Math.max(1, Math.round((new Date(r.moveOutDate.slice(0, 10)) - new Date(r.moveInDate.slice(0, 10))) / 86400000)))
      .sort((a, b) => a - b)
    const totalNights = nights.reduce((s, n) => s + n, 0)
    const mid = nights.length / 2
    const median = nights.length ? (nights[Math.floor(mid)] + nights[Math.ceil(mid) - 1]) / 2 : 0

    const ages = countBy(guests, g => AGE_BANDS.find(([, lo, hi]) => g.age !== null && g.age >= lo && g.age <= hi)?.[0] || UNKNOWN)
    const ageRows = [...AGE_BANDS.map(b => b[0]), UNKNOWN].map(label => ({ label, value: ages.get(label) || 0 })).filter(r => r.value)
    const provinceRows = [...countBy(guests, g => g.province?.name || UNKNOWN)]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => (a.label === UNKNOWN) - (b.label === UNKNOWN) || b.value - a.value)
    const regionRows = [...countBy(guests, g => g.province?.region || UNKNOWN)]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => (a.label === UNKNOWN) - (b.label === UNKNOWN) || b.value - a.value)
    const nightCounts = countBy(nights, n => Math.min(n, 5))
    const nightRows = [1, 2, 3, 4, 5].map(n => ({ label: n === 5 ? '5+ คืน' : `${n} คืน`, value: nightCounts.get(n) || 0 })).filter(r => r.value)
    const topAge = ageRows.filter(r => r.label !== UNKNOWN).sort((a, b) => b.value - a.value)[0]

    return {
      guests: guests.length, stays: nights.length, totalNights, median, max: nights[nights.length - 1] || 0,
      average: nights.length ? totalNights / nights.length : 0,
      ageRows, provinceRows, regionRows, nightRows, topAge,
    }
  }, [residents, scope, month])

  const topRegion = stats.regionRows.find(r => r.label !== UNKNOWN)
  const tiles = [
    { label: 'ผู้เข้าพักทั้งหมด', value: `${stats.guests} คน`, note: topRegion ? `${topRegion.label} ${percent(topRegion.value, stats.guests)}%` : 'ยังไม่มีข้อมูลที่อยู่' },
    { label: 'จำนวนคืนรวม', value: `${stats.totalNights} คืน`, note: `จาก ${stats.stays} รายการจอง` },
    { label: 'เฉลี่ยต่อการเข้าพัก', value: `${stats.average.toFixed(2)} คืน`, note: `มัธยฐาน ${stats.median} คืน (สูงสุด ${stats.max})` },
    { label: 'ช่วงอายุหลัก', value: stats.topAge?.label || '—', note: stats.topAge ? `${percent(stats.topAge.value, stats.guests)}% ของผู้เข้าพัก` : 'ยังไม่มีข้อมูลวันเกิด' },
  ]

  return (
    <div>
      <PageHeader title="สถิติผู้เข้าพัก" description={`ผู้พักรายวันจากปฏิทินการจอง — ${scope === 'all' ? 'ทุกช่วงเวลา' : formatMonth(month)}`} />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center bg-neutral-100 rounded-xl p-1">
          {[['month', 'รายเดือน'], ['all', 'ทั้งหมด']].map(([key, label]) => (
            <button key={key} onClick={() => setScope(key)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${scope === key ? 'bg-white text-neutral-800 shadow-sm' : 'text-neutral-500'}`}>{label}</button>
          ))}
        </div>
        {scope === 'month' && (
          <div className="w-44">
            <DatePickerField showMonthPicker selected={new Date(`${month}-01T00:00:00`)} placeholder="เลือกเดือน"
              onChange={d => d && setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {tiles.map(t => (
          <Card key={t.label}>
            <CardContent className="pt-4">
              <div className="text-xs text-neutral-500">{t.label}</div>
              <div className="text-2xl font-bold text-neutral-800 mt-1">{t.value}</div>
              <div className="text-[11px] text-neutral-400 mt-1">{t.note}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {stats.guests === 0 ? (
        <Card><CardContent className="pt-6 text-center text-sm text-neutral-400">ไม่มีการเข้าพักในช่วงนี้</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Panel title="จำนวนผู้เข้าพักตามช่วงอายุ"><Bars rows={stats.ageRows} total={stats.guests} /></Panel>
          <Panel title="จังหวัดภูมิลำเนา"><div className="max-h-72 overflow-y-auto"><Bars rows={stats.provinceRows} total={stats.guests} /></div></Panel>
          <Panel title="สัดส่วนภูมิภาค">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Donut share={topRegion ? percent(topRegion.value, stats.guests) : 0} label={topRegion?.label || UNKNOWN} />
              <div className="flex-1 w-full"><Bars rows={stats.regionRows} total={stats.guests} /></div>
            </div>
          </Panel>
          <Panel title="จำนวนคืนที่เข้าพัก"><div className="pb-6"><Columns rows={stats.nightRows} total={stats.stays} /></div></Panel>
        </div>
      )}
    </div>
  )
}
