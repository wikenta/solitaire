import type { Card } from '../core/types'
import { cardTheme } from '../core/theme'

export function CardView({ card }: { card: Card }) {
  if (!card.faceUp) {
    return <div className="card-face-down" role="img" aria-label="Card back" style={{ width: cardTheme.width, height: cardTheme.height }} />
  }
  const isRed = card.suit === '♥' || card.suit === '♦'
  return (
    <div className={`card-face-up ${isRed ? 'red' : 'black'}`} style={{ width: cardTheme.width, height: cardTheme.height }}>
      <div className="corner tl" style={{ fontSize: cardTheme.cornerFontPx }}>
        <div>{card.rank}</div>
        <div>{card.suit}</div>
      </div>
      <div className="center-suit" style={{ fontSize: cardTheme.centerFontPx }}>{card.suit}</div>
      <div className="corner br" style={{ fontSize: cardTheme.cornerFontPx }}>
        <div>{card.rank}</div>
        <div>{card.suit}</div>
      </div>
    </div>
  )
}


