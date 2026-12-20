import { useRef, useState, useLayoutEffect } from 'react'

const BASE_WIDTH = 550
const A4_RATIO = 297 / 210

export default function PreviewWrapper({ children }) {
  const outerRef = useRef(null)
  const innerRef = useRef(null)
  const [dim, setDim] = useState(null)

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return
    const update = () => {
      const cw = outer.clientWidth
      if (!cw) return
      const s = cw / BASE_WIDTH
      // ขยายความสูงเต็มหน้า A4 แม้เนื้อหาจะสั้น (document-style page)
      const minH = BASE_WIDTH * A4_RATIO
      const h = Math.max(inner.scrollHeight, minH) * s
      setDim({ scale: s, height: h })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(outer)
    ro.observe(inner)
    return () => ro.disconnect()
  }, [])

  const scale = dim?.scale ?? 1
  const height = dim?.height ?? 0

  return (
    <div ref={outerRef} className="overflow-hidden bg-white" style={{ height: height || 'auto' }}>
      <div ref={innerRef} data-preview-scaler="true" style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: BASE_WIDTH }}>
        {children}
      </div>
    </div>
  )
}
