import { useCallback, useMemo, useRef, useState } from 'react'
import { BoardSurface } from '../components/BoardSurface'
import { CardView } from '../components/CardView'
import type { BoardSize, EntityId, GameRules, GameState, Position } from './types'
import { cardTheme } from './theme'
import { findBestSnap } from './snap'
import { WinModal } from './WinModal'

export function GameHost({ rules }: { rules: GameRules }) {
  const [, setBoard] = useState<BoardSize>({ width: 0, height: 0 })
  const [state, setState] = useState<GameState>(() => ({ entities: {}, positions: {}, draggingId: null }))
  const [renderOrder, setRenderOrder] = useState<EntityId[]>([])
  const dragOriginRef = useRef<Record<EntityId, Position>>({})

  const boardRef = useRef<BoardSize>({ width: 0, height: 0 })
  const initDoneRef = useRef(false)

  const ensureInit = useCallback(
    (size: BoardSize) => {
      // keep UI state for board size
      setBoard(size)

      // forced restart signal (used by WinModal)
      if (size.width === 0 && size.height === 0) {
        const base = boardRef.current.width && boardRef.current.height ? boardRef.current : size
        const next = rules.init(base)
        setState(() => next)
        setRenderOrder(Object.keys(next.entities))
        initDoneRef.current = true
        return
      }

      const prevSize = boardRef.current
      // initial creation
      if (!initDoneRef.current || !prevSize.width || !prevSize.height) {
        const next = rules.init(size)
        setState(() => next)
        setRenderOrder(Object.keys(next.entities))
        initDoneRef.current = true
        boardRef.current = size
        return
      }

      // resize: scale all positions & slot coords proportionally
      const sx = size.width / prevSize.width
      const sy = size.height / prevSize.height
      setState((prev) => {
        const positions = Object.fromEntries(
          Object.entries(prev.positions || {}).map(([id, p]) => [
            id,
            { x: (p as Position).x * sx, y: (p as Position).y * sy },
          ])
        )
        let slots = prev.slots
        if (slots) {
          slots = Object.fromEntries(
            Object.entries(slots).map(([k, s]) => [
              k,
              { ...(s as any), x: (s as any).x * sx, y: (s as any).y * sy },
            ])
          ) as any
        }
        return { ...prev, positions, slots }
      })
      setRenderOrder((r) => r) // keep order unchanged
      boardRef.current = size
    },
    [rules]
  )

  const onPointerDown = useCallback<React.PointerEventHandler<HTMLDivElement>>((e) => {
    const target = (e.target as HTMLElement).closest('[data-entity-id]') as HTMLElement | null
    if (!target) return
    const id = target.dataset.entityId as EntityId
    let allowed = true
    setState((curr) => {
      if (rules.canDrag && !rules.canDrag(curr, id)) allowed = false
      return curr
    })
    if (!allowed) return
    setState((prev) => {
      // remember origin position of the dragged card
      const pos = prev.positions[id]
      if (pos) dragOriginRef.current[id] = pos
      return { ...prev, draggingId: id }
    })
    setRenderOrder((prev) => {
      const without = prev.filter((x) => x !== id)
      return [...without, id]
    })
    try {
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    } catch {}
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const onPointerMove = useCallback<React.PointerEventHandler<HTMLDivElement>>(
    (e) => {
      const el = e.currentTarget as HTMLElement | null
      if (!el) return
      const rect = el.getBoundingClientRect()
      const pos: Position = { x: e.clientX - rect.left - cardTheme.width / 2, y: e.clientY - rect.top - cardTheme.height / 2 }
      setState((prev) => {
        if (!prev.draggingId) return prev
        const next = { ...prev, positions: { ...prev.positions, [prev.draggingId]: pos } }
        return rules.onDrag ? rules.onDrag(next, prev.draggingId, pos) : next
      })
    },
    [rules]
  )

  const onPointerUp = useCallback<React.PointerEventHandler<HTMLDivElement>>(
    (e) => {
      const el = e.currentTarget as HTMLElement | null
      let pos: Position | null = null
      if (el) {
        const rect = el.getBoundingClientRect()
        pos = { x: e.clientX - rect.left - cardTheme.width / 2, y: e.clientY - rect.top - cardTheme.height / 2 }
      }
      setState((prev) => {
        if (!prev.draggingId) return prev
        let working = prev
        if (pos) {
          // snapping: query targets from rules and apply best snap
          const targets = rules.getSnapTargets ? rules.getSnapTargets(working) : []
          const snapped = findBestSnap(working, working.draggingId!, pos, targets, rules.canStackOn)
          const finalPos = snapped ?? pos
          working = { ...working, positions: { ...working.positions, [working.draggingId!]: finalPos } }
        }
        const next = pos && rules.onDrop ? rules.onDrop(working, working.draggingId!, pos) : working

        // decide acceptance: if moving card removed or frozen or moved to discard, accept; else revert to origin
        const movingIdNow = working.draggingId!
        const origin = dragOriginRef.current[movingIdNow]
        let finalState = next
        let accepted = false
        if (!next.entities[movingIdNow]) {
          accepted = true
        } else {
          const movedCard = next.entities[movingIdNow]
          const movedPos = next.positions[movingIdNow]
          if (movedCard?.frozen) accepted = true
          const discard = next.slots?.discard
          if (!accepted && movedPos && discard) {
            const dx = movedPos.x - discard.x
            const dy = movedPos.y - discard.y
            if (Math.hypot(dx, dy) <= 60) accepted = true
          }
        }
        if (!accepted && origin) {
          finalState = { ...next, positions: { ...next.positions, [movingIdNow]: origin } }
        }
        // cleanup origin
        delete dragOriginRef.current[movingIdNow]
        return { ...finalState, draggingId: null }
      })
      try {
        if (el && (el as any).hasPointerCapture?.(e.pointerId)) {
          el.releasePointerCapture?.(e.pointerId)
        }
      } catch {}
    },
    [rules]
  )

  const orderedIds = useMemo(() => renderOrder, [renderOrder])
  const snapTargets = useMemo(() => (rules.getSnapTargets ? rules.getSnapTargets(state) : []), [rules, state])

  return (
    <BoardSurface className="board" onSize={ensureInit} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
      {snapTargets.filter((t) => t.kind === 'slot').map((t) => (
        <div
          key={`slot-${(t as any).id}`}
          className="slot-outline"
          style={{
            transform: `translate(${(t as any).position.x}px, ${(t as any).position.y}px)`,
            width: cardTheme.width,
            height: cardTheme.height,
            zIndex: 0,
          }}
        />
      ))}
      {orderedIds.map((id, idx) => {
        const card = state.entities[id]
        if (!card) return null
        return (
          <div
            key={card.id}
            className="card-wrapper"
            data-entity-id={card.id}
            style={{
              transform: `translate(${state.positions[card.id]?.x ?? 0}px, ${state.positions[card.id]?.y ?? 0}px)`,
              zIndex: (state.draggingId === card.id ? 1000 : 0) + idx + 1,
            }}
          >
            <CardView card={card} />
          </div>
        )
      })}
      <WinModal visible={!!state.win} onClose={() => ensureInit({ width: 0, height: 0 })} />
    </BoardSurface>
  )
}


