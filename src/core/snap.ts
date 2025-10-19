import type { EntityId, GameState, Position, SnapTarget } from './types'

export function distance(a: Position, b: Position): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.hypot(dx, dy)
}

export function findBestSnap(
  state: GameState,
  movingId: EntityId,
  pos: Position,
  targets: SnapTarget[],
  canStackOn?: (state: GameState, baseId: EntityId, movingId: EntityId) => boolean,
  radius = 40
): Position | null {
  let best: { d: number; p: Position } | null = null
  for (const t of targets) {
    if (t.kind === 'slot') {
      const d = distance(pos, t.position)
      if (d <= radius && (best === null || d < best.d)) {
        best = { d, p: t.position }
      }
    } else if (t.kind === 'stack') {
      const basePos = state.positions[t.baseEntityId]
      if (!basePos) continue
      if (canStackOn && !canStackOn(state, t.baseEntityId, movingId)) continue
      const targetPos = { x: basePos.x + t.offset.x, y: basePos.y + t.offset.y }
      const d = distance(pos, targetPos)
      if (d <= radius && (best === null || d < best.d)) {
        best = { d, p: targetPos }
      }
    }
  }
  return best?.p ?? null
}



