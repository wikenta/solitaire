export type CardSuit = '♠' | '♥' | '♦' | '♣'
export type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'

export type EntityId = string

export type Card = {
  id: EntityId
  suit: CardSuit
  rank: CardRank
  faceUp: boolean
  frozen?: boolean
}

export type Position = { x: number; y: number }

export type GameState = {
  entities: Record<EntityId, Card>
  positions: Record<EntityId, Position>
  draggingId: EntityId | null
  win?: boolean
  slots?: Record<string, Position>
}

export type BoardSize = { width: number; height: number }

export interface GameRules {
  name: string

  // Called once when board size is known or when a reset is requested
  init(board: BoardSize): GameState

  // Optional hooks to constrain or react to dragging
  onDrag?(state: GameState, entityId: EntityId, pos: Position): GameState
  onDrop?(state: GameState, entityId: EntityId, pos: Position): GameState

  // Optional: provide snapping targets and rules
  getSnapTargets?(state: GameState): SnapTarget[]
  canStackOn?(state: GameState, baseId: EntityId, movingId: EntityId): boolean
  canDrag?(state: GameState, entityId: EntityId): boolean
}

export type SnapTarget =
  | { kind: 'slot'; id: string; position: Position }
  | { kind: 'stack'; baseEntityId: EntityId; offset: Position }


