import { useEffect } from 'react'
import { pieces } from '../theme'
import { playSound } from '../sounds'

const NAMES = {
  p: 'Pawn Uprising',
  n: 'Knight Stomp',
  b: 'Bishop Strike',
  r: 'Rook Crush',
  q: 'Queen Slash',
  k: 'King’s Verdict',
}

// plays over the board on checkmate. tap to skip
export default function Finisher({ move, onDone }) {
  const attacker = move.color + (move.promotion || move.piece).toUpperCase()
  const king = (move.color === 'w' ? 'b' : 'w') + 'K'

  useEffect(() => {
    playSound('slam')
    const end = setTimeout(() => playSound('end'), 900)
    const done = setTimeout(onDone, 2800)
    return () => {
      clearTimeout(end)
      clearTimeout(done)
    }
  }, [])

  return (
    <div className={`finisher f-${attacker[1].toLowerCase()}`} onClick={onDone}>
      <div className="flash" />
      <div className="ring" />
      <div className="stage">
        <div className="attacker">{pieces[attacker]({})}</div>
        <div className="victim">{pieces[king]({})}</div>
      </div>
      <h1>CHECKMATE</h1>
      <p>{NAMES[attacker[1].toLowerCase()]}</p>
    </div>
  )
}
