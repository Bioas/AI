import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { api, getCurrentMonth } from '../lib/api'
import { formatMonth, calcWaterCost, getPrevMeter } from '../lib/constants'
import { getBillItems } from '../lib/bill'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [rooms, setRooms] = useState([])
  const [meters, setMeters] = useState([])
  const [settings, setSettings] = useState({
    dormName: '', address: '', phone: '', taxId: '', rateElec: 7, rateWater: 20,
    waterFlatEnabled: true, waterFlatCap: 4, waterFlatFee: 150,
    channelToken: '', channelSecret: '', logo: '', commonFee: 0, internetFee: 0, extraBedRate: 200, stamp: '',
  })
  const [toasts, setToasts] = useState([])
  const [modal, setModal] = useState(null)
  const [editRoom, setEditRoom] = useState(null)
  const [meterMonth, setMeterMonth] = useState(getCurrentMonth())
  const [invMonth, setInvMonth] = useState(getCurrentMonth())
  const [viewInv, setViewInv] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [residents, setResidents] = useState([])
  const [editResident, setEditResident] = useState(null)
  const [viewOnly, setViewOnly] = useState(false)
  const [lineUsers, setLineUsers] = useState([])
  const [meterLocal, setMeterLocal] = useState({})
  const [invoices, setInvoices] = useState([])

  const toast = useCallback((msg, err = false) => {
    const id = Date.now().toString(36)
    setToasts(p => [...p, { id, msg, err }])
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3500)
  }, [])

  function seedDemoData(setRooms, setMeters, setSettings, setResidents) {
    const rooms = [
      { id: '101', roomNumber: '101', roomType: 'มีทีวี', prevElecMeter: 1000, prevWaterMeter: 500, rentPrice: 3500, status: 'มีผู้เช่า', tenantName: 'สมชาย ใจดี' },
      { id: '102', roomNumber: '102', roomType: 'ไม่มีทีวี', prevElecMeter: 2000, prevWaterMeter: 800, rentPrice: 3000, status: 'มีผู้เช่า', tenantName: 'สมหญิง รักดี' },
      { id: '103', roomNumber: '103', roomType: 'มีทีวี', prevElecMeter: 1500, prevWaterMeter: 600, rentPrice: 3500, status: 'ว่าง' },
      { id: '201', roomNumber: '201', roomType: 'ไม่มีทีวี', prevElecMeter: 500, prevWaterMeter: 200, rentPrice: 2500, status: 'มีผู้เช่า', tenantName: 'มานะ ขยัน' },
      { id: 'd1', roomNumber: 'D1', roomCode: 'D1', roomType: 'มีทีวี', rentalType: 'daily', prevElecMeter: 0, prevWaterMeter: 0, rentPrice: 550, status: 'ว่าง' },
      { id: 'd2', roomNumber: 'D2', roomCode: 'D2', roomType: 'มีทีวี', rentalType: 'daily', prevElecMeter: 0, prevWaterMeter: 0, rentPrice: 550, status: 'ว่าง' },
      { id: 'd3', roomNumber: 'D3', roomCode: 'D3', roomType: 'ไม่มีทีวี', rentalType: 'daily', prevElecMeter: 0, prevWaterMeter: 0, rentPrice: 450, status: 'ว่าง' },
    ]
    const residents = [
      { id: 'r1', name: 'สมชาย ใจดี', idCard: '1234567890123', phone: '0812345678', roomId: '101', moveInDate: '2025-01-01', moveOutDate: '2026-12-31', deposit: 3500 },
      { id: 'r2', name: 'สมหญิง รักดี', idCard: '9876543210123', phone: '0898765432', roomId: '102', moveInDate: '2025-03-01', moveOutDate: '2026-06-30', deposit: 3000 },
      { id: 'r3', name: 'มานะ ขยัน', idCard: '4567890123456', phone: '0654321987', roomId: '201', moveInDate: '2025-06-01', moveOutDate: '2026-09-30', deposit: 2500 },
    ]
    const meters = [
      { id: 'm1', roomId: '101', month: '2026-03', elec: 1100, water: 520 },
      { id: 'm2', roomId: '102', month: '2026-03', elec: 2100, water: 830 },
      { id: 'm3', roomId: '201', month: '2026-03', elec: 600, water: 220 },
      { id: 'm4', roomId: '101', month: '2026-04', elec: 1200, water: 540 },
      { id: 'm5', roomId: '102', month: '2026-04', elec: 2200, water: 860 },
      { id: 'm6', roomId: '201', month: '2026-04', elec: 700, water: 250 },
    ]
    const settings = { dormName: 'หอพักตัวอย่าง', address: '123 ถนนสุขใจ แขวงสนุก เขตบันเทิง กรุงเทพฯ 10100', phone: '021234567', rateElec: 7, rateWater: 20, waterFlatEnabled: true, waterFlatCap: 4, waterFlatFee: 150 }
    setRooms(rooms)
    setMeters(meters)
    setSettings(settings)
    setResidents(residents)
  }

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [r, m, s, res, lu, inv] = await Promise.all([
        api('/api/rooms', 'GET'),
        api('/api/meters', 'GET'),
        api('/api/settings', 'GET'),
        api('/api/residents', 'GET'),
        api('/api/line/users', 'GET').catch(() => []),
        api('/api/invoices', 'GET').catch(() => []),
      ])
      const hasData = (r && r.length > 0)
      if (hasData) {
        setRooms(r)
        setMeters(m || [])
        setSettings(s || {})
        setResidents(res || [])
        setLineUsers(lu || [])
        setInvoices(inv || [])
      } else {
        seedDemoData(setRooms, setMeters, setSettings, setResidents)
      }
    } catch (e) {
      console.error('fetchAll error:', e)
      seedDemoData(setRooms, setMeters, setSettings, setResidents)
    }
    setLoading(false)
  }, [toast])

  useEffect(() => { fetchAll() }, [fetchAll])

  // guest: ออกบิลให้การจองที่ระบุ (ห้องรายวันมีได้หลายการจอง) แทนผู้พักล่าสุดของห้อง
  const calcInv = useCallback((room, m, guest) => {
      const saved = guest
        ? invoices.find(x => x.roomId === room.id && (x.residentId
            ? x.residentId === guest.id
            : x.moveInDate && x.moveInDate.slice(0, 10) === (guest.moveInDate || '').slice(0, 10)))
        // ไม่หยิบเอกสารของการจองอื่นในห้องเดียวกันมาแทนผู้พักปัจจุบัน
        : invoices.find(x => x.roomId === room.id && x.month && x.month.startsWith(m) &&
            (!x.residentId || !room.residentId || x.residentId === room.residentId))
      if (saved) {
        const resData = residents.find(r => r.id === saved.residentId)
        return {
          room: saved.roomNumber, tenant: saved.tenantName || 'ไม่ระบุ',
          phone: saved.tenantPhone || '',
          userId: saved.tenantUserId || '',
          month: saved.month, rent: saved.rent,
          days: saved.days || 0,
          extraBed: saved.extraBed || 0,
          extraBedCost: saved.extraBedCost || 0,
          discount: saved.discount || 0,
          elecUnits: saved.elecUnits, elecCost: saved.elecCost,
          waterUnits: saved.waterUnits, waterCost: saved.waterCost,
          prevElec: saved.prevElec || 0, curElec: saved.curElec || 0,
          prevWater: saved.prevWater || 0, curWater: saved.curWater || 0,
          total: saved.total,
          rateElec: saved.rateElec, rateWater: saved.rateWater,
          paid: saved.paid || false,
          moveInDate: saved.moveInDate || resData?.moveInDate || '',
          moveOutDate: saved.moveOutDate || resData?.moveOutDate || '',
          tenantType: saved.tenantType || resData?.tenantType || 'individual',
          companyName: saved.companyName || resData?.companyName || '',
          companyAddress: saved.companyAddress || resData?.companyAddress || '',
          companyTaxId: saved.companyTaxId || resData?.companyTaxId || '',
          commonFee: saved.commonFee || 0,
          internetFee: saved.internetFee || 0,
          residentId: saved.residentId || '',
          items: saved.items, docDate: saved.docDate || '', docNo: saved.docNo || '', receiptNo: saved.receiptNo || '',
          _saved: true, _id: saved.id,
        }
      }

    const cur = meters.find(x => x.roomId === room.id && x.month === m) || { elec: 0, water: 0 }
    const prev = getPrevMeter(room.id, m, meters, room.prevElecMeter || 0, room.prevWaterMeter || 0)
    const eu = Math.max(0, Number(cur.elec || 0) - Number(prev.elec || 0))
    const wu = Math.max(0, Number(cur.water || 0) - Number(prev.water || 0))
    const waterCost = calcWaterCost(wu, settings.rateWater, settings)
    const resident = guest || (room.residentId ? residents.find(r => r.id === room.residentId) : null)
    // ผู้พักปัจจุบันใช้ค่าจากห้อง การจองอื่น/เช็คเอาท์แล้วใช้ค่าที่เก็บไว้กับการจอง
    const extras = !guest || guest.id === room.residentId ? room : guest
    const roomNumber = room.roomNumber || room.number
    const rentPrice = room.rentPrice || room.rent
    const cf = settings.commonFee || 0
    const elecCost = eu * settings.rateElec

    const isRoomDaily = room.rentalType === 'daily' || room.rentalType === 'รายวัน'
    const isResidentDaily = resident && (resident.rentalType === 'daily' || resident.rentalType === 'รายวัน')
    const isDaily = isResidentDaily || (isRoomDaily && !resident)
    // รายวันไม่คิดค่าอินเทอร์เน็ต (เป็นค่าบริการรายเดือน)
    const inf = isDaily ? 0 : settings.internetFee || 0
    let rent = rentPrice
    let days = 1
    if (isDaily && resident?.moveInDate && resident?.moveOutDate) {
      const checkIn = new Date(resident.moveInDate)
      const checkOut = new Date(resident.moveOutDate)
      days = Math.max(1, Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24)))
      rent = days * rentPrice
    }

    const extraBedCount = Number(extras.extraBed) || 0
    const extraBedRate = Number(settings.extraBedRate) || 200
    const extraBedCost = isDaily ? extraBedCount * extraBedRate : 0
    const discount = Number(extras.discount) || 0
    return {
      room: roomNumber, tenant: resident?.name || room.tenantName || 'ไม่ระบุ',
      phone: resident?.phone || room.tenantPhone || '',
      userId: resident?.lineUserId || room.tenantUserId || '',
      month: m, rent, days, extraBed: extraBedCount, extraBedCost, discount,
      elecUnits: eu, elecCost,
      waterUnits: wu, waterCost,
      prevElec: prev.elec || 0, curElec: cur.elec || 0,
      prevWater: prev.water || 0, curWater: cur.water || 0,
      total: rent + extraBedCost - discount + elecCost + waterCost + cf + inf,
      rateElec: settings.rateElec, rateWater: settings.rateWater,
      moveInDate: resident?.moveInDate || room.moveInDate || '',
      moveOutDate: resident?.moveOutDate || room.moveOutDate || '',
      tenantType: resident?.tenantType || 'individual',
      companyName: resident?.companyName || '',
      companyAddress: resident?.companyAddress || '',
      companyTaxId: resident?.companyTaxId || '',
      residentId: guest?.id || '',
      isDaily: !!isDaily,
      _saved: false,
    }
  }, [meters, residents, settings, invoices])

  const saveInvoice = useCallback(async (room, inv, isReceipt) => {
    try {
      const resident = room.residentId ? residents.find(r => r.id === room.residentId) : null
      const data = {
        ...(isReceipt ? { paid: true } : {}),
        roomId: room.id,
        roomNumber: inv.room,
        tenantName: inv.tenant,
        tenantPhone: inv.phone,
        tenantUserId: inv.userId,
        month: inv.month,
        rent: inv.rent,
        days: inv.days || 0,
        extraBed: inv.extraBed || 0,
        extraBedCost: inv.extraBedCost || 0,
        discount: inv.discount || 0,
        elecUnits: inv.elecUnits,
        elecCost: inv.elecCost,
        waterUnits: inv.waterUnits,
        waterCost: inv.waterCost,
        prevElec: inv.prevElec,
        curElec: inv.curElec,
        prevWater: inv.prevWater,
        curWater: inv.curWater,
        total: inv.total,
        rateElec: inv.rateElec,
        rateWater: inv.rateWater,
        commonFee: (inv._saved ? inv.commonFee : settings.commonFee) || 0,
        internetFee: (inv._saved ? inv.internetFee : inv.isDaily ? 0 : settings.internetFee) || 0,
        ...(inv.items ? { items: inv.items } : {}),
        ...(inv.residentId ? { residentId: inv.residentId } : {}),
        ...(inv.docNo ? { docNo: inv.docNo } : {}),
        ...(inv.receiptRequested ? { receiptRequested: true } : {}),
        moveInDate: inv.moveInDate || resident?.moveInDate || '',
        moveOutDate: inv.moveOutDate || resident?.moveOutDate || '',
        tenantType: inv.tenantType || resident?.tenantType || 'individual',
        companyName: inv.companyName || resident?.companyName || '',
        companyAddress: inv.companyAddress || resident?.companyAddress || '',
        companyTaxId: inv.companyTaxId || resident?.companyTaxId || '',
      }
      const result = await api('/api/invoices', 'POST', data)
      await fetchAll()
      toast('บันทึกเอกสารเรียบร้อย')
      return result
    } catch (e) {
      toast(`บันทึกไม่สำเร็จ: ${e.message}`, true)
    }
  }, [residents, settings, fetchAll, toast])

  const initMeterLocal = useCallback(() => {
    const local = {}
    rooms.filter(r => r.residentId || r.tenantName).forEach(r => {
      const cur = meters.find(x => x.roomId === r.id && x.month === meterMonth) || { elec: '', water: '' }
      const prev = getPrevMeter(r.id, meterMonth, meters, r.prevElecMeter ?? '', r.prevWaterMeter ?? '')
      local[r.id] = { cur: { ...cur }, prev }
    })
    setMeterLocal(local)
  }, [rooms, meters, meterMonth])

  useEffect(() => { initMeterLocal() }, [initMeterLocal])

  const setMeterField = useCallback((rid, section, field, val) => {
    setMeterLocal(prev => ({
      ...prev,
      [rid]: {
        ...prev[rid],
        [section]: { ...prev[rid]?.[section], [field]: val },
      },
    }))
  }, [])

  const saveAllMeters = useCallback(async () => {
    let saved = 0
    let errors = 0
    for (const rid of Object.keys(meterLocal)) {
      const data = meterLocal[rid]
      if (data.cur.elec !== '' || data.cur.water !== '') {
        const existing = meters.find(x => x.roomId === rid && x.month === meterMonth)
        const body = { roomId: rid, month: meterMonth, elec: Number(data.cur.elec) || 0, water: Number(data.cur.water) || 0 }
        try {
          if (existing) {
            await api('/api/meters', 'PUT', { roomId: rid, month: meterMonth, elec: body.elec, water: body.water })
          } else {
            await api('/api/meters', 'POST', body)
          }
          saved++
        } catch (e) {
          console.error(`saveMeter error for room ${rid}:`, e)
          errors++
        }
      }
    }
    await fetchAll()
    if (errors > 0) {
      toast(`บันทึก ${saved} รายการสำเร็จ, ${errors} รายการผิดพลาด`, true)
    } else {
      toast(`บันทึก ${saved} รายการสำเร็จ`)
    }
  }, [meterLocal, meters, meterMonth, fetchAll, toast])

  const saveRoom = useCallback(async (data) => {
    try {
      const method = data.id ? 'PUT' : 'POST'
      await api('/api/rooms', method, data.id ? { ...data } : data)
      await fetchAll()
      setModal(null)
      setEditRoom(null)
      toast(data.id ? 'แก้ไขห้องสำเร็จ' : 'เพิ่มห้องสำเร็จ')
    } catch (e) {
      toast(`ไม่สำเร็จ: ${e.message}`, true)
    }
  }, [fetchAll, toast])

  const deleteRoom = useCallback(async (id) => {
    try {
      await api('/api/rooms', 'DELETE', { id })
      await fetchAll()
      toast('ลบห้องสำเร็จ')
    } catch (e) {
      toast(`ลบไม่สำเร็จ: ${e.message}`, true)
    }
  }, [fetchAll, toast])

  const fetchResidents = useCallback(async (search = '') => {
    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : ''
      const res = await api(`/api/residents${query}`, 'GET')
      setResidents(res || [])
    } catch (e) {
      toast(`โหลดข้อมูลผู้พักไม่สำเร็จ: ${e.message}`, true)
    }
  }, [toast])

  const fetchRooms = useCallback(async (params = '') => {
    try {
      const res = await api(`/api/rooms${params}`, 'GET')
      setRooms(res || [])
    } catch (e) {
      toast(`โหลดข้อมูลห้องไม่สำเร็จ: ${e.message}`, true)
    }
  }, [toast])

  const fetchMeters = useCallback(async () => {
    try {
      const res = await api('/api/meters', 'GET')
      setMeters(res || [])
    } catch (e) {
      toast(`โหลดข้อมูลมิเตอร์ไม่สำเร็จ: ${e.message}`, true)
    }
  }, [toast])

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api('/api/settings', 'GET')
      setSettings(res || {})
    } catch (e) {
      toast(`โหลดการตั้งค่าไม่สำเร็จ: ${e.message}`, true)
    }
  }, [toast])

  const saveResident = useCallback(async (data) => {
    try {
      const method = data.id ? 'PUT' : 'POST'
      await api('/api/residents', method, data)
      await fetchResidents()
      await fetchRooms()
      setModal(null)
      setEditResident(null)
      toast(data.id ? 'แก้ไขข้อมูลผู้พักสำเร็จ' : 'เพิ่มผู้พักอาศัยสำเร็จ')
    } catch (e) {
      toast(`ไม่สำเร็จ: ${e.message}`, true)
    }
  }, [fetchResidents, fetchRooms, toast])

  const deleteResident = useCallback(async (id) => {
    try {
      await api('/api/residents', 'DELETE', { id })
      await fetchResidents()
      toast('ลบข้อมูลผู้พักสำเร็จ')
    } catch (e) {
      toast(`ลบไม่สำเร็จ: ${e.message}`, true)
    }
  }, [fetchResidents, toast])

  const assignResidentToRoom = useCallback(async (residentId, roomId) => {
    try {
      const resident = residents.find(r => r.id === residentId)
      if (!resident) { toast('ไม่พบข้อมูลผู้พัก', true); return }
      const room = rooms.find(r => r.id === roomId)
      if (!room) { toast('ไม่พบห้อง', true); return }
      const resolvedRentalType = resident.rentalType || room.rentalType || 'monthly'
      await api('/api/residents', 'PUT', {
        id: residentId,
        name: resident.name,
        idCard: resident.idCard,
        phone: resident.phone,
        email: resident.email || '',
        roomId,
        moveInDate: resident.moveInDate,
        moveOutDate: resident.moveOutDate,
        deposit: resident.deposit,
        licensePlate: resident.licensePlate || '',
        emergencyContact: resident.emergencyContact || '',
        emergencyPhone: resident.emergencyPhone || '',
        lineUserId: resident.lineUserId || '',
        rentalType: resolvedRentalType,
        tenantType: resident.tenantType || 'individual',
        companyName: resident.companyName || '',
        companyAddress: resident.companyAddress || '',
        companyTaxId: resident.companyTaxId || '',
      })
      await fetchResidents()
      await fetchRooms()
      toast('มอบหมายผู้เช่าเข้าห้องสำเร็จ')
    } catch (e) {
      toast(`ไม่สำเร็จ: ${e.message}`, true)
    }
  }, [residents, rooms, fetchResidents, fetchRooms, toast])

  const fetchLineUsers = useCallback(async (params = '') => {
    try {
      const res = await api(`/api/line/users${params}`, 'GET')
      setLineUsers(res || [])
    } catch (e) {
      console.error('fetchLineUsers error:', e)
    }
  }, [])

  const syncLineFollowers = useCallback(async () => {
    try {
      const res = await fetch('/api/line/sync-followers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json()
      if (res.ok) {
        await fetchLineUsers()
        toast(`นำเข้าข้อมูลสำเร็จ: เพิ่มใหม่ ${data.imported} อัปเดต ${data.updated} รวม ${data.total} คน`)
        return true
      }
      toast(`ไม่สำเร็จ: ${data.error || 'Unknown error'}`, true)
      return false
    } catch (e) {
      toast(`ไม่สำเร็จ: ${e.message}`, true)
      return false
    }
  }, [fetchLineUsers, toast])

  const toggleLineUser = useCallback(async (userId) => {
    try {
      const res = await api(`/api/line/users/${userId}/toggle`, 'PUT')
      setLineUsers(prev => prev.map(u => u.userId === userId ? { ...u, isActive: res.isActive } : u))
      toast(res.isActive ? 'เปิดใช้งานผู้ใช้นี้แล้ว' : 'ปิดใช้งานผู้ใช้นี้แล้ว')
    } catch (e) {
      toast(`ไม่สำเร็จ: ${e.message}`, true)
    }
  }, [toast])

  const mapLineUser = useCallback(async (userId, residentId) => {
    try {
      await api(`/api/line/users/${userId}/map`, 'PUT', { residentId })
      await fetchLineUsers()
      toast('เชื่อมโยง LINE กับผู้พักสำเร็จ')
    } catch (e) {
      toast(`ไม่สำเร็จ: ${e.message}`, true)
    }
  }, [fetchLineUsers, toast])

  const unmapLineUser = useCallback(async (userId) => {
    try {
      await api(`/api/line/users/${userId}/unmap`, 'PUT')
      await fetchLineUsers()
      toast('ยกเลิกการเชื่อมโยง LINE สำเร็จ')
    } catch (e) {
      toast(`ไม่สำเร็จ: ${e.message}`, true)
    }
  }, [fetchLineUsers, toast])

  const downloadPdf = useCallback(async (inv) => {
    let el = document.getElementById('invoicePdfContent')
    let isReceipt = false
    if (!el) {
      el = document.getElementById('receiptPdfContent')
      isReceipt = true
    }
    if (!el) return
    try {
      const scaler = el.closest('[data-preview-scaler]')
      const origTransform = scaler ? scaler.style.transform : null
      if (scaler) scaler.style.transform = 'none'

      const { jsPDF } = await import('jspdf')
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(el, { scale: 3, useCORS: true, backgroundColor: '#ffffff' })

      if (scaler) scaler.style.transform = origTransform
      const doc = new jsPDF('p', 'mm', 'a4')
      const mg = 10
      const pw = 210 - mg * 2
      const ph = (canvas.height * pw) / canvas.width
      const maxH = 297 - mg * 2
      const finalH = Math.min(ph, maxH)
      const finalW = (canvas.width * finalH) / canvas.height
      const offsetX = mg + (pw - finalW) / 2
      doc.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', offsetX, mg, finalW, finalH)
      const prefix = isReceipt ? 'receipt' : 'invoice'
      doc.save(`${prefix}_${inv.room}_${inv.month}.pdf`)
      toast('ดาวน์โหลด PDF สำเร็จ')
    } catch (e) {
      toast(`PDF error: ${e.message}`, true)
    }
  }, [toast])

  const downloadContractPdf = useCallback(async (resident) => {
    const el = document.getElementById('contractPdfContent')
    if (!el) return
    try {
      const { jsPDF } = await import('jspdf')
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
      const doc = new jsPDF('p', 'mm', 'a4')
      const mg = 10
      const pw = 210 - mg * 2
      const ph = 297 - mg * 2
      const imgW = canvas.width
      const imgH = canvas.height
      const ratio = pw / imgW
      const pageH = ph / ratio
      const srcY = 0
      const cropH = Math.min(pageH, imgH)
      const canvasCrop = document.createElement('canvas')
      canvasCrop.width = imgW
      canvasCrop.height = cropH
      const ctx = canvasCrop.getContext('2d')
      ctx.drawImage(canvas, 0, srcY, imgW, cropH, 0, 0, imgW, cropH)
      doc.addImage(canvasCrop.toDataURL('image/jpeg', 0.95), 'JPEG', mg, mg, pw, cropH * ratio)
      doc.save(`contract_${resident.name?.replace(/\s/g, '_')}.pdf`)
      toast('ดาวน์โหลดสัญญา PDF สำเร็จ')
    } catch (e) {
      toast(`PDF error: ${e.message}`, true)
    }
  }, [toast])

  const sendLineMsg = useCallback(async (to, text) => {
    if (!settings.channelToken) {
      toast('กรุณาตั้งค่า Channel Access Token ก่อน', true)
      return false
    }
    try {
      const res = await fetch('/api/line/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, text, token: settings.channelToken }),
      })
      const data = await res.json()
      if (res.ok) { toast('ส่ง LINE สำเร็จ!'); return true }
      toast('ส่งไม่สำเร็จ: ' + (data.error || data.message || 'Unknown error'), true)
      return false
    } catch (err) { toast('ข้อผิดพลาด: ' + err.message, true); return false }
  }, [settings.channelToken, toast])

  const sendPdfToLine = useCallback(async (inv, type = 'invoice') => {
    if (!inv.userId) { toast('ผู้พักห้องนี้ยังไม่ได้กรอก LINE User ID', true); return false }
    if (!settings.channelToken) { toast('กรุณาตั้งค่า Channel Access Token ก่อน', true); return false }

    try {
      const label = type === 'receipt' ? 'ใบเสร็จรับเงิน' : 'ใบแจ้งหนี้'
      toast(`กำลังส่ง${label}...`)

      const items = getBillItems(inv, false, settings).map(({ desc, detail, amount }) => ({ desc, detail: detail || '', amount }))
      const total = items.reduce((s, i) => s + i.amount, 0)
      const monthLabel = formatMonth(inv.month)

      const res = await fetch('/api/send-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: inv.userId,
          token: settings.channelToken,
          type,
          items,
          total,
          tenantName: inv.tenant,
          roomNumber: inv.room,
          billingMonth: monthLabel,
          dormName: settings.dormName,
          dormAddress: settings.address,
          dormPhone: settings.phone,
          logo: settings.logo || null,
          qrCode: settings.qrCode || null,
          signature: settings.signature || null,
          stamp: settings.stamp || null,
          taxId: settings.taxId || null,
          docNumber: (type === 'receipt' ? inv.receiptNo : null) || inv.docNumber || null,
          docDate: inv.docDate || null,
        }),
      })

      const data = await res.json()
      if (res.ok) { toast(`ส่ง${label}ทาง LINE สำเร็จ!`); return true }
      toast('ส่งไม่สำเร็จ: ' + (data.error || 'Unknown error'), true)
      return false
    } catch (e) {
      toast(`ส่งไม่สำเร็จ: ${e.message}`, true)
      return false
    }
  }, [settings, toast])

  const saveSettingsDelayed = useCallback((() => {
    let timer
    return (key, value) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const s = { ...settings, [key]: value }
        setSettings(s)
        api('/api/settings', 'POST', s).catch(e => console.error('saveSettings error:', e))
      }, 800)
    }
  })(), [settings])

  const uploadLogo = useCallback((e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 2 * 1024 * 1024) { toast('ไฟล์ใหญ่เกิน 2MB', true); return }
    const reader = new FileReader()
    reader.onload = (ev) => {
      const s = { ...settings, logo: ev.target?.result }
      api('/api/settings', 'POST', s).then(() => { setSettings(s); toast('อัปโหลดโลโก้สำเร็จ') }).catch(e => toast(`อัปโหลดไม่สำเร็จ: ${e.message}`, true))
    }
    reader.readAsDataURL(f)
  }, [settings, toast])

  const removeLogo = useCallback(() => {
    const s = { ...settings, logo: '' }
    api('/api/settings', 'POST', s).then(() => { setSettings(s); toast('ลบโลโก้สำเร็จ') }).catch(e => toast(`ลบไม่สำเร็จ: ${e.message}`, true))
  }, [settings, toast])

  const uploadQr = useCallback((e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 2 * 1024 * 1024) { toast('ไฟล์ใหญ่เกิน 2MB', true); return }
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const base64 = ev.target?.result
      const s = { ...settings, qrCode: base64 }
      try {
        await api('/api/settings', 'POST', s)
        await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: base64, filename: 'qr.png' })
        })
        setSettings(s)
        toast('อัปโหลด QR Code สำเร็จ')
      } catch (e) { toast(`อัปโหลดไม่สำเร็จ: ${e.message}`, true) }
    }
    reader.readAsDataURL(f)
  }, [settings, toast])

  const removeQr = useCallback(() => {
    const s = { ...settings, qrCode: '' }
    api('/api/settings', 'POST', s).then(() => { setSettings(s); toast('ลบ QR Code สำเร็จ') }).catch(e => toast(`ลบไม่สำเร็จ: ${e.message}`, true))
  }, [settings, toast])

  const uploadSignature = useCallback((e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 2 * 1024 * 1024) { toast('ไฟล์ใหญ่เกิน 2MB', true); return }
    const reader = new FileReader()
    reader.onload = (ev) => {
      const s = { ...settings, signature: ev.target?.result }
      api('/api/settings', 'POST', s).then(() => { setSettings(s); toast('อัปโหลดลายเซ็นสำเร็จ') }).catch(e => toast(`อัปโหลดไม่สำเร็จ: ${e.message}`, true))
    }
    reader.readAsDataURL(f)
  }, [settings, toast])

  const removeSignature = useCallback(() => {
    const s = { ...settings, signature: '' }
    api('/api/settings', 'POST', s).then(() => { setSettings(s); toast('ลบลายเซ็นสำเร็จ') }).catch(e => toast(`ลบไม่สำเร็จ: ${e.message}`, true))
  }, [settings, toast])

  const uploadStamp = useCallback((e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 2 * 1024 * 1024) { toast('ไฟล์ใหญ่เกิน 2MB', true); return }
    const reader = new FileReader()
    reader.onload = (ev) => {
      const s = { ...settings, stamp: ev.target?.result }
      api('/api/settings', 'POST', s).then(() => { setSettings(s); toast('อัปโหลดตรายางสำเร็จ') }).catch(e => toast(`อัปโหลดไม่สำเร็จ: ${e.message}`, true))
    }
    reader.readAsDataURL(f)
  }, [settings, toast])

  const removeStamp = useCallback(() => {
    const s = { ...settings, stamp: '' }
    api('/api/settings', 'POST', s).then(() => { setSettings(s); toast('ลบตรายางสำเร็จ') }).catch(e => toast(`ลบไม่สำเร็จ: ${e.message}`, true))
  }, [settings, toast])

  const exportData = useCallback(() => {
    const data = { rooms, meters, residents, settings, invoices, exportDate: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `dorm_backup_${new Date().toISOString().slice(0, 10)}.json`
    a.click(); URL.revokeObjectURL(url)
    toast('Export สำเร็จ')
  }, [rooms, meters, residents, settings, invoices, toast])

  const importData = useCallback(async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      try {
        const d = JSON.parse(ev.target?.result.replace(/^\uFEFF/, ''))
        if (!d.rooms || !d.settings) { toast('ไฟล์ JSON ไม่ถูกต้อง', true); return }
        await api('/api/import', 'POST', d)
        await fetchAll()
        toast('Import สำเร็จ')
      } catch (err) { toast(err.message, true) }
    }
    reader.readAsText(f)
  }, [fetchAll, toast])

  const value = {
    rooms, meters, residents, lineUsers, settings, loading, error, invoices,
    modal, setModal, editRoom, setEditRoom,
    editResident, setEditResident, viewOnly, setViewOnly,
    meterMonth, setMeterMonth, invMonth, setInvMonth,
    viewInv, setViewInv, toasts,
    meterLocal, setMeterField,
    fetchAll, toast,
    calcInv, saveAllMeters, initMeterLocal, saveInvoice,
    saveRoom, deleteRoom,
    fetchResidents, fetchRooms, fetchMeters, fetchSettings, saveResident, deleteResident, assignResidentToRoom,
    fetchLineUsers, toggleLineUser, mapLineUser, unmapLineUser, syncLineFollowers,
    downloadPdf, downloadContractPdf, sendLineMsg, sendPdfToLine,
    saveSettingsDelayed, uploadLogo, removeLogo, uploadQr, removeQr, uploadSignature, removeSignature,
    uploadStamp, removeStamp,
    exportData, importData,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
