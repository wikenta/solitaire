import type { BoardSize, Card, EntityId, GameRules, GameState, Position, SnapTarget } from '../core/types'
import { cardTheme } from '../core/theme'

function createCard(id: string, rank: Card['rank'], suit: Card['suit'], faceUp = true): Card {
  return { id, rank, suit, faceUp }
}

function shuffleInPlace<T>(arr: T[]) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const t = arr[i]
    arr[i] = arr[j]
    arr[j] = t
  }
}

export const pairs: GameRules = {
  name: 'Pairs',
  init(board: BoardSize): GameState {
    // 36-card deck: ranks 6..A, 4 suits
    const ranks: Card['rank'][] = ['6','7','8','9','10','J','Q','K','A']
    const suits: Card['suit'][] = ['♠','♥','♦','♣']

    const deck: { id: EntityId; rank: Card['rank']; suit: Card['suit'] }[] = []
    for (const r of ranks) {
      for (const s of suits) {
        const id = `pairs-${r}${s}`
        deck.push({ id, rank: r, suit: s })
      }
    }
    shuffleInPlace(deck)

    // Layout: 9 columns, stacked in each column so only ~20% of upper card is visible
    const cardW = cardTheme.width
    const cardH = cardTheme.height
    const cols = 9
    const hGap = 16
    const vGap = Math.round(cardH * cardTheme.stackOverlapRatio) // show ratio of height

    const totalWidth = cols * cardW + (cols - 1) * hGap
    const startX = Math.max(8, (board.width - totalWidth) / 2)
    const rows = Math.ceil(deck.length / cols)
    const totalHeight = cardH + vGap * (rows - 1)
    const startY = Math.max(8, (board.height - totalHeight) / 2)

    const entities: Record<EntityId, Card> = {}
    const positions: Record<EntityId, Position> = {}

    deck.forEach((c, index) => {
      const col = index % cols
      const row = Math.floor(index / cols)
      const x = startX + col * (cardW + hGap)
      const y = startY + row * vGap
      entities[c.id] = createCard(c.id, c.rank, c.suit, true)
      positions[c.id] = { x, y }
    })

    // fixed discard slot position (to the right of last column)
    const discardPos: Position = { x: startX + (cols - 1) * (cardW + hGap) + cardW + 40, y: startY }
    return { entities, positions, draggingId: null, win: false, slots: { discard: discardPos } }
  },
  getSnapTargets(state): SnapTarget[] {
    // allow stacking onto last card in each column with small downward offset
    const offsets: Position = { x: 0, y: Math.round(cardTheme.height * cardTheme.stackOverlapRatio) }
    const targets: SnapTarget[] = []
    const ids = Object.keys(state.positions)
    // group by column using x position
    const byX = new Map<number, { id: EntityId; x: number; y: number }[]>()
    for (const id of ids) {
      const p = state.positions[id]
      const list = byX.get(p.x) ?? []
      list.push({ id, x: p.x, y: p.y })
      byX.set(p.x, list)
    }
    for (const list of byX.values()) {
      list.sort((a, b) => a.y - b.y)
      const last = list[list.length - 1]
      if (last) targets.push({ kind: 'stack', baseEntityId: last.id, offset: offsets })
    }
    // fixed discard slot from state
    if (state.slots?.discard) targets.push({ kind: 'slot', id: 'discard', position: state.slots.discard })
    return targets
  },
  canDrag(state, id) {
    // forbid dragging from discard and frozen cards
    const card = state.entities[id]
    if (!card || card.frozen) return false
    const p = state.positions[id]
    if (!p) return false
    // if card is at discard slot area, block dragging
    if (state.slots?.discard) {
      const dx = Math.abs(p.x - state.slots.discard.x)
      const dy = Math.abs(p.y - state.slots.discard.y)
      if (dx <= 60 && dy <= 60) return false
    }
    // is there any card directly below in the same column (same x) with larger y?
    for (const [otherId, op] of Object.entries(state.positions)) {
      if (otherId === id) continue
      if (op.x === p.x && op.y > p.y) return false
    }
    return true
  },
  onDrop(state, movingId) {
    // New mechanic: pair forms when dropping the bottom card of one column onto the bottom card
    // of another column with the same rank. Also allow collapsing consecutive equal ranks within same column.
    const moving = state.entities[movingId]
    if (!moving) return state

    // find closest card center under moving position (stack snap already applied)
    const movingPos = state.positions[movingId]
    let targetId: EntityId | null = null
    let bestDist = Infinity
    for (const [id, p] of Object.entries(state.positions)) {
      if (id === movingId) continue
      const dx = (p.x) - (movingPos.x)
      const dy = (p.y) - (movingPos.y)
      const d = Math.hypot(dx, dy)
      if (d < bestDist) { bestDist = d; targetId = id as EntityId }
    }
    if (!targetId) return state

    const target = state.entities[targetId]
    if (!target) return state

    // Both must be bottom cards of their columns
    const isBottom = (id: EntityId) => {
      const p = state.positions[id]
      for (const [oid, op] of Object.entries(state.positions)) {
        if (oid === id) continue
        if (op.x === p.x && op.y > p.y) return false
      }
      return true
    }

    const bottomMoving = isBottom(movingId)
    const bottomTarget = isBottom(targetId)

    // Same column consecutive collapse: allow if same rank and target is directly below moving in same column
    const sameColumn = state.positions[movingId].x === state.positions[targetId].x
    const consecutiveSameRank = sameColumn && moving.rank === target.rank && state.positions[targetId].y < state.positions[movingId].y

    if ((bottomMoving && bottomTarget && moving.rank === target.rank) || consecutiveSameRank) {
      // move both cards to discard pile, face up, frozen, stacked without slight offset
      const base = state.slots?.discard ?? { x: 0, y: 0 }
      const offsetStep = { x: 0, y: 0 }
      // count current discard pile size
      const isInDiscard = (p: Position) => Math.abs(p.x - base.x) <= 2 * cardTheme.width && Math.abs(p.y - base.y) <= 2 * cardTheme.height && p.x >= base.x - 1 && p.y >= base.y - 1
      const discardCount = Object.values(state.positions).filter((p) => isInDiscard(p) && !(p.x in {})).filter((p) => p.x >= base.x && p.y >= base.y).length

      const newEntities = { ...state.entities }
      newEntities[movingId] = { ...newEntities[movingId], faceUp: true, frozen: true }
      newEntities[targetId] = { ...newEntities[targetId], faceUp: true, frozen: true }

      const newPositions = { ...state.positions }
      newPositions[movingId] = { x: base.x + offsetStep.x * discardCount, y: base.y + offsetStep.y * discardCount }
      newPositions[targetId] = { x: base.x + offsetStep.x * (discardCount + 1), y: base.y + offsetStep.y * (discardCount + 1) }

      const remainingActive = Object.values(newEntities).filter((c) => !c.frozen).length
      const win = remainingActive === 0
      return { ...state, entities: newEntities, positions: newPositions, win }
    }

    return state
  },
}


