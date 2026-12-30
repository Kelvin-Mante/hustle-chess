import { useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { boardTheme, pieces } from '../theme'

// position of a square as % of the board, for effects
function spot(square, flipped) {
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  return {
    left: `${(flipped ? 7 - file : file) * 12.5}%`,
    top: `${(flipped ? rank : 7 - rank) * 12.5}%`,
  }
}

export default function Board({ chess, fen, shownMove, live, over, flipped, onMove }) {
  const [selected, setSelected] = useState(null)
  const [promo, setPromo] = useState(null) // { from, to }
  const canPlay = live && !over
  const turn = chess.turn()
  const isMine = (square) => chess.get(square)?.color === turn
  const targets = canPlay && selected && isMine(selected) ? chess.moves({ square: selected, verbose: true }) : []

  function attempt(from, to) {
    if (!canPlay || !to) return false
    const option = chess.moves({ square: from, verbose: true }).find((m) => m.to === to)
    if (!option) return false
    setSelected(null)
    if (option.promotion) {
      setPromo({ from, to })
      return false
    }
    onMove(from, to)
    return true
  }

  function onSquareClick({ square }) {
    if (!canPlay) return
    if (selected && attempt(selected, square)) return
    setSelected(isMine(square) && square !== selected ? square : null)
  }

  const styles = {}
  if (shownMove) {
    styles[shownMove.from] = { background: 'rgba(255,214,10,0.38)' }
    styles[shownMove.to] = { background: 'rgba(255,214,10,0.48)' }
  }
  if (live && chess.isCheck()) {
    const king = chess.board().flat().find((p) => p?.type === 'k' && p.color === turn)
    styles[king.square] = { background: 'radial-gradient(circle, #ff2d2d 30%, rgba(255,0,0,0) 75%)' }
  }
  if (targets.length || (canPlay && selected && isMine(selected))) {
    styles[selected] = { background: 'rgba(120,190,60,0.6)' }
    for (const m of targets) {
      styles[m.to] = {
        background: m.captured
          ? 'radial-gradient(circle, transparent 60%, rgba(20,60,10,0.55) 62%)'
          : 'radial-gradient(circle, rgba(20,60,10,0.5) 18%, transparent 20%)',
        cursor: 'pointer',
      }
    }
  }

  

  return (
    <div className="board-wrap">
      <div>
        <Chessboard
          options={{
            ...boardTheme,
            position: fen,
            boardOrientation: flipped ? 'black' : 'white',
            squareStyles: styles,
            animationDurationInMs: 120,
            dragActivationDistance: 5,
            onSquareClick,
            onPieceDrag: ({ square }) => isMine(square) && setSelected(square),
            onPieceDrop: ({ sourceSquare, targetSquare }) => attempt(sourceSquare, targetSquare),
          }}
        />
      </div>

      {live && shownMove?.captured && (
        <div key={fen} className="burst" style={spot(shownMove.to, flipped)}>
          {Array.from({ length: 10 }, (_, i) => (
            <b key={i} style={{ '--a': `${i * 36}deg` }} />
          ))}
        </div>
      )}

      {promo && (
        <div className="shade inside" onClick={() => setPromo(null)}>
          <div className="promo">
            {['q', 'r', 'b', 'n'].map((p) => (
              <button
                key={p}
                onClick={() => {
                  onMove(promo.from, promo.to, p)
                  setPromo(null)
                }}
              >
                {pieces[turn + p.toUpperCase()]({})}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
