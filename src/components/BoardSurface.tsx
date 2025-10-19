import { useEffect, useRef } from 'react'

export function BoardSurface({
  className,
  onSize,
  children,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  className?: string
  onSize: (size: { width: number; height: number }) => void
  children: React.ReactNode
  onPointerDown: React.PointerEventHandler<HTMLDivElement>
  onPointerMove: React.PointerEventHandler<HTMLDivElement>
  onPointerUp: React.PointerEventHandler<HTMLDivElement>
}) {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const cr = entry.contentRect
      onSize({ width: cr.width, height: cr.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [onSize])

  return (
    <div
      ref={ref}
      className={className ?? 'board'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {children}
    </div>
  )
}



