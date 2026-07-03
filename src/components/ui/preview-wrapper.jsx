import { useRef, useState, useLayoutEffect } from 'react'

export default function PreviewWrapper({ children }) {
  const outerRef = useRef(null)
  const innerRef = useRef(null)
  const [dim, setDim] = useState(null)

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return
    const cw = outer.clientWidth
    const s = Math.min(1, cw / 550)
    setDim({ scale: s, height: inner.scrollHeight * s })
  }, [])

  const scale = dim?.scale ?? 1
  const height = dim?.height ?? 0

  return (
    <div ref={outerRef} className="overflow-hidden" style={{ height: height || 'auto' }}>
      <div ref={innerRef} data-preview-scaler="true" style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: 550 }}>
        {children}
      </div>
    </div>
  )
}
