import type { GameRules } from '../core/types'
import { klondike } from './klondike'
import { spider } from './spider'
import { freecell } from './freecell'
import { yukon } from './yukon'
import { pyramid } from './pyramid'
import { pairs } from './pairs'

export const games: Record<string, GameRules> = {
  klondike,
  spider,
  freecell,
  yukon,
  pyramid,
  pairs,
}

export const gameLabels: Record<keyof typeof games, string> = {
  klondike: 'Косынка',
  spider: 'Паук',
  freecell: 'Свободная ячейка',
  yukon: 'Юкон',
  pyramid: 'Пирамида',
  pairs: 'Пары',
}



