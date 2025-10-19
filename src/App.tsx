import { useMemo, useState } from 'react'
import './App.css'
import { GameHost } from './core/GameHost'
import type { GameRules } from './core/types'
import { games, gameLabels } from './games'

function App() {
  const [key, setKey] = useState<keyof typeof games>('klondike')
  const rules: GameRules = useMemo(() => games[key], [key])

  return (
    <>
      <div style={{ position: 'fixed', top: 8, left: 8, zIndex: 10 }} className="game-buttons">
        {Object.keys(games).map((k) => {
          const active = k === key
          return (
            <button
              key={k}
              className={`game-btn ${active ? 'active' : ''}`}
              onClick={() => setKey(k as keyof typeof games)}
            >
              {gameLabels[k as keyof typeof games]}
            </button>
          )
        })}
        <button className="game-btn" onClick={() => setKey((k) => k)}>Заново</button>
      </div>
      <GameHost key={key} rules={rules} />
    </>
  )
}

export default App
