// อ่านบัตรประชาชนจากรูปถ่าย — ประมวลผลในเบราว์เซอร์ รูปไม่ถูกส่งออกจากเครื่องและไม่ถูกเก็บ

const TH_MONTHS = ['มค', 'กพ', 'มีค', 'เมย', 'พค', 'มิย', 'กค', 'สค', 'กย', 'ตค', 'พย', 'ธค']
const EN_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function isValidThaiId(id) {
  if (!/^\d{13}$/.test(id || '')) return false
  const sum = [...id.slice(0, 12)].reduce((s, d, i) => s + Number(d) * (13 - i), 0)
  return (11 - (sum % 11)) % 10 === Number(id[12])
}

const toIso = (day, monthIndex, yearCe) =>
  monthIndex < 0 || day < 1 || day > 31 ? '' : `${yearCe}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

export function parseIdCardText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)

  // เลขบัตร: เลือกชุด 13 หลักที่ตรวจเลขท้ายผ่านก่อน
  const candidates = lines.flatMap(l => (l.match(/\d[\d \-.]{11,22}\d/g) || []).map(s => s.replace(/\D/g, '')))
    .filter(s => s.length === 13)
  const idCard = candidates.find(isValidThaiId) || candidates[0] || ''

  let birthDate = ''
  const en = /Birth\D{0,8}(\d{1,2})\s*([A-Za-z]{3})[A-Za-z]*\.?\s*((?:19|20)\d{2})/i.exec(text)
  if (en) birthDate = toIso(Number(en[1]), EN_MONTHS.indexOf(en[2].toLowerCase()), Number(en[3]))
  if (!birthDate) {
    const th = /เกิด\D{0,12}(\d{1,2})\s*([ก-์. ]{2,10}?)\s*(2[45]\d{2})/.exec(text)
    if (th) birthDate = toIso(Number(th[1]), TH_MONTHS.indexOf(th[2].replace(/[. ]/g, '')), Number(th[3]) - 543)
  }

  let name = ''
  const thName = /(?:นางสาว|น\.ส\.|นาย|นาง|เด็กชาย|เด็กหญิง)\s*([ก-๙ ]{3,})/.exec(text)
  if (thName) name = thName[0].replace(/\s+/g, ' ').trim()
  if (!name) {
    const first = /Name\s+((?:Mr|Mrs|Miss)\.?\s*[A-Za-z]+)/i.exec(text)?.[1]
    const last = /Last\s*name\s+([A-Za-z]+)/i.exec(text)?.[1]
    name = [first, last].filter(Boolean).join(' ')
  }

  let address = ''
  const at = lines.findIndex(l => /ที่\s*อยู่/.test(l))
  if (at >= 0) {
    const parts = [lines[at].replace(/^.*?ที่\s*อยู่\s*/, '')]
    const next = lines[at + 1] || ''
    if (/(ต\.|อ\.|จ\.|แขวง|เขต|จังหวัด)/.test(next)) parts.push(next)
    address = parts.join(' ').replace(/\s+/g, ' ').trim()
  }

  return { name, birthDate, idCard, address }
}

// ขยายรูปและแปลงเป็นขาวดำ ช่วยให้อ่านตัวอักษรบนลายพื้นบัตรได้ดีขึ้น
async function prepareImage(file) {
  const bitmap = await createImageBitmap(file)
  const scale = 1800 / bitmap.width
  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.filter = 'grayscale(1) contrast(1.4)'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

export async function scanIdCard(file, onProgress) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(['tha', 'eng'], 1, {
    logger: m => { if (m.status === 'recognizing text') onProgress?.(m.progress) },
  })
  try {
    const { data } = await worker.recognize(await prepareImage(file))
    return parseIdCardText(data.text)
  } finally {
    await worker.terminate()
  }
}
