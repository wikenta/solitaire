export function WinModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  if (!visible) return null
  return (
    <div className="win-overlay" role="dialog" aria-modal="true">
      <div className="win-card">
        <div className="win-title">Поздравляем!</div>
        <div className="win-sub">Вы собрали все пары 🎉</div>
        <button className="game-btn" onClick={onClose}>Сыграть ещё</button>
      </div>
    </div>
  )
}



