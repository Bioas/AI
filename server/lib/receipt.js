// เลขที่ใบเสร็จ BPR-000, BPR-001, ... ออกครั้งเดียวแล้วเก็บไว้กับเอกสาร
const PATTERN = /^BPR-(\d+)$/

let queue = Promise.resolve()

async function assign(db) {
  const invoices = await db.collection('invoices').find({}).toArray()
  const pending = invoices
    .filter(x => !x.receiptNo && (x.paid || x.receiptRequested))
    .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))
  if (pending.length === 0) return

  // ตัวนับกันไม่ให้เลขของใบเสร็จที่ถูกลบกลับมาใช้ซ้ำ
  const counter = await db.collection('counters').findOne({ _id: 'receipt' })
  let next = invoices.reduce((max, x) => {
    const m = PATTERN.exec(x.receiptNo || '')
    return m ? Math.max(max, Number(m[1]) + 1) : max
  }, counter?.next || 0)

  for (const inv of pending) {
    await db.collection('invoices').updateOne(
      { id: inv.id },
      { $set: { receiptNo: `BPR-${String(next++).padStart(3, '0')}` } }
    )
  }
  await db.collection('counters').updateOne({ _id: 'receipt' }, { $set: { next } }, { upsert: true })
}

// ทำทีละคำขอ ไม่ให้สองคำขอหยิบเลขเดียวกัน
export function assignReceiptNumbers(db) {
  const run = queue.then(() => assign(db))
  queue = run.catch(() => {})
  return run
}
