import type { BoardSize, Card, EntityId, GameRules, GameState, Position } from '../core/types'

function createCard(id: string, rank: Card['rank'], suit: Card['suit'], faceUp = true): Card {
  return { id, rank, suit, faceUp }
}

export const spider: GameRules = {
  name: 'Spider (Stub)',
  init(board: BoardSize): GameState {
    const center: Position = { x: board.width / 2 - 40, y: board.height / 2 - 60 }
    const entities: Record<EntityId, Card> = {
      'spider-demo': createCard('spider-demo', 'Q', '♣', true),
    }
    const positions: Record<EntityId, Position> = {
      'spider-demo': center,
    }
    return { entities, positions, draggingId: null }
  },
}



