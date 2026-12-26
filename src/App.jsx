import { lazy, Suspense, useEffect, useCallback, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { SpeedInsights } from '@vercel/speed-insights/react'
import Sidebar from './components/Sidebar'
import ToastContainer from './components/Toast'
import { useApp } from './context/AppContext'
import { printElement } from './lib/print'
import Spinner from './components/ui/spinner'
import PreviewWrapper from './components/ui/preview-wrapper'

const Analytics = lazy(() => import('./components/analytics'))
const BillEditModal = lazy(() => import('./components/BillEditModal'))
const Dashboard = lazy(() => import('./components/dashboard'))
const Room = lazy(() => import('./components/room'))
const RoomDetail = lazy(() => import('./components/RoomDetail'))
const Meters = lazy(() => import('./components/meters'))
const Billing = lazy(() => import('./components/billing'))
const Documents = lazy(() => import('./components/documents'))
const Resident = lazy(() => import('./components/resident'))
const Setting = lazy(() => import('./components/setting'))
const Calendar = lazy(() => import('./components/calendar'))
const RoomModal = lazy(() => import('./components/RoomModal'))
const ResidentModal = lazy(() => import('./components/ResidentModal'))
const InvoicePreview = lazy(() => import('./components/InvoicePreview'))
const ReceiptPreview = lazy(() => import('./components/ReceiptPreview'))
const ModalOverlay = lazy(() => import('./components/ui/modal'))

const printBill = (id, inv) => {
  const el = document.getElementById(id)
  if (el) printElement(el, inv.docNumber || `bill_${inv.room}`)
}

export default function App() {
  const { modal, viewInv: openedInv, downloadPdf, sendPdfToLine, setModal, settings, invoices } = useApp()
  const [editingBill, setEditingBill] = useState(false)
  const location = useLocation()
  const isDocumentsPage = location.pathname === '/documents'
  const closeModal = useCallback(() => { setModal(null); setEditingBill(false) }, [])

  // บิลที่เปิดจากปฏิทินแสดงตามเอกสารที่บันทึกล่าสุด จึงเห็นค่าที่แก้ทันที
  const booking = openedInv?._booking
  const savedDoc = booking && invoices.find(x => x.roomId === booking.roomId && (x.residentId
    ? x.residentId === openedInv.residentId
    : (x.moveInDate || '').slice(0, 10) === booking.checkIn))
  const viewInv = !savedDoc ? openedInv : {
    ...openedInv,
    ...savedDoc,
    room: savedDoc.roomNumber,
    tenant: savedDoc.tenantName,
    docNumber: (modal === 'receipt' ? savedDoc.receiptNo : savedDoc.docNo) || openedInv.docNumber,
    _saved: true,
    _id: savedDoc.id,
  }

  useEffect(() => {
    document.title = settings.dormName || 'ระบบจัดการหอพัก'
  }, [settings.dormName])

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar dormName={settings.dormName} />

      <main className="flex-1 ml-0 md:ml-64 min-h-screen">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 md:px-8 lg:px-10 pt-16 md:pt-0 py-4 sm:py-6 md:py-8 lg:py-10">
          <Suspense fallback={<Spinner />}>
            <AnimatePresence mode="wait">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/rooms" element={<Room />} />
                <Route path="/rooms/:id" element={<RoomDetail />} />
                <Route path="/meters" element={<Meters />} />
                <Route path="/billing" element={<Billing />} />
                <Route path="/documents" element={<Documents />} />
                <Route path="/residents" element={<Resident />} />
                <Route path="/settings" element={<Setting />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/analytics" element={<Analytics />} />
              </Routes>
            </AnimatePresence>
          </Suspense>
        </div>
      </main>

      <ToastContainer />

      <SpeedInsights />

      <Suspense fallback={null}>{modal === 'room' && <RoomModal />}</Suspense>
      <Suspense fallback={null}>{modal === 'resident' && <ResidentModal />}</Suspense>

      <Suspense fallback={null}>
        {modal === 'invoice' && viewInv && !editingBill && (
              <ModalOverlay open={true} onClose={closeModal} maxWidth="max-w-3xl">
            <div className="p-6">
              <h3 className="text-base font-semibold text-neutral-800 mb-4"><svg className="text-lime-500 w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> ใบแจ้งหนี้</h3>
              <PreviewWrapper>
                <InvoicePreview inv={viewInv} />
              </PreviewWrapper>
              <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
                <button onClick={closeModal} className="h-9 px-4 rounded-xl text-sm font-medium text-neutral-500 hover:bg-neutral-100 transition-colors">ปิด</button>
                {savedDoc && <button onClick={() => setEditingBill(true)} className="h-9 px-4 rounded-xl text-sm font-semibold text-neutral-700 bg-white border border-neutral-200 hover:bg-neutral-50 transition-colors">แก้ไข</button>}
                <button onClick={() => printBill('invoicePdfContent', viewInv)} className="h-9 px-4 rounded-xl text-sm font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 transition-colors">พิมพ์</button>
                <button onClick={() => downloadPdf(viewInv)} className="h-9 px-4 rounded-xl text-sm font-medium bg-gradient-to-br from-lime-400 to-lime-500 text-neutral-900 hover:from-lime-300 hover:to-lime-400 transition-all shadow-md shadow-lime-200/50 font-semibold"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> PDF</button>
                {!isDocumentsPage && !viewInv._isDaily && <button onClick={() => sendPdfToLine(viewInv)} className="h-9 px-4 rounded-xl text-sm font-medium bg-gradient-to-br from-teal-400 to-teal-500 text-white hover:from-teal-300 hover:to-teal-400 transition-all shadow-md shadow-teal-200/50"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg> LINE</button>}
              </div>
            </div>
          </ModalOverlay>
        )}
        {modal === 'receipt' && viewInv && !editingBill && (
              <ModalOverlay open={true} onClose={closeModal} maxWidth="max-w-3xl">
            <div className="p-6">
              <h3 className="text-base font-semibold text-neutral-800 mb-4"> ใบเสร็จรับเงิน</h3>
              <PreviewWrapper>
                <ReceiptPreview inv={viewInv} />
              </PreviewWrapper>
              <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-neutral-100">
                <button onClick={closeModal} className="h-9 px-4 rounded-xl text-sm font-medium text-neutral-500 hover:bg-neutral-100 transition-colors">ปิด</button>
                {savedDoc && <button onClick={() => setEditingBill(true)} className="h-9 px-4 rounded-xl text-sm font-semibold text-neutral-700 bg-white border border-neutral-200 hover:bg-neutral-50 transition-colors">แก้ไข</button>}
                <button onClick={() => printBill('receiptPdfContent', viewInv)} className="h-9 px-4 rounded-xl text-sm font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 transition-colors">พิมพ์</button>
                <button onClick={() => downloadPdf(viewInv)} className="h-9 px-4 rounded-xl text-sm font-medium bg-gradient-to-br from-emerald-400 to-emerald-500 text-white hover:from-emerald-300 hover:to-emerald-400 transition-all shadow-md shadow-emerald-200/50 font-semibold"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> PDF</button>
                {!isDocumentsPage && !viewInv._isDaily && <button onClick={() => sendPdfToLine(viewInv, 'receipt')} className="h-9 px-4 rounded-xl text-sm font-medium bg-gradient-to-br from-teal-400 to-teal-500 text-white hover:from-teal-300 hover:to-teal-400 transition-all shadow-md shadow-teal-200/50"><svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg> LINE</button>}
              </div>
            </div>
          </ModalOverlay>
        )}
        {editingBill && savedDoc && (modal === 'invoice' || modal === 'receipt') && (
          <BillEditModal inv={viewInv} isDaily={viewInv._isDaily} type={modal} onClose={() => setEditingBill(false)} />
        )}
      </Suspense>
    </div>
  )
}
