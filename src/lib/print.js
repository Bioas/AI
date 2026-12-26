// พิมพ์เฉพาะตัวเอกสาร (ไม่รวมหน้าเว็บรอบๆ) ผ่าน iframe ที่ซ่อนไว้
export async function printElement(el, title) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0'
  document.body.appendChild(frame)

  const win = frame.contentWindow
  const doc = win.document
  const styles = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map(n => n.outerHTML).join('')
  doc.open()
  // ชื่อ title ใช้เป็นชื่อไฟล์เริ่มต้นเมื่อเลือก "บันทึกเป็น PDF"
  doc.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title></title>${styles}
<style>
  @page { size: A4; margin: 8mm; }
  html, body { margin: 0; padding: 0; background: #fff; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body > div { width: 550px; zoom: 1.2; margin: 0 auto; }
</style></head><body>${el.outerHTML}</body></html>`)
  doc.close()
  doc.title = title || document.title

  // รอสไตล์ รูปภาพ และฟอนต์ให้พร้อมก่อนพิมพ์
  await new Promise(resolve => {
    if (doc.readyState === 'complete') resolve()
    else win.addEventListener('load', resolve, { once: true })
  })
  await doc.fonts?.ready

  win.addEventListener('afterprint', () => frame.remove(), { once: true })
  win.focus()
  win.print()
}
