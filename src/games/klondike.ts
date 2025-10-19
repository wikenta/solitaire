import type { BoardSize, Card, EntityId, GameRules, GameState, Position } from '../core/types'

function createCard(id: string, rank: Card['rank'], suit: Card['suit'], faceUp = true): Card {
  return { id, rank, suit, faceUp }
}

export const klondike: GameRules = {
  name: 'Klondike (Demo)',
  init(board: BoardSize): GameState {
    const center: Position = { x: board.width / 2 - 40, y: board.height / 2 - 60 }
    const entities: Record<EntityId, Card> = {
      'demo-A♠': createCard('demo-A♠', 'A', '♠', true),
      'demo-back': createCard('demo-back', 'K', '♥', false),
    }
    const positions: Record<EntityId, Position> = {
      'demo-A♠': center,
      'demo-back': { x: center.x + 120, y: center.y },
    }
    return { entities, positions, draggingId: null }
  },
  onDrag(state) {
    return state
  },
  onDrop(state) {
    return state
  },
}



