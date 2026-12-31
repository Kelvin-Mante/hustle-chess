import { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { playSound } from './sounds'

export const TIME_CONTROLS = [
  { label: '1 min', base: 60, inc: 0 },
  { label: '3 | 2', base: 180, inc: 2 },
  { label: '5 min', base: 300, inc: 0 },
  { label: '10 min', base: 600, inc: 0 },
]

const fresh = (tc) => ({ w: tc.base * 1000, b: tc.base * 1000 })
const colorName = (c) => (c === 'w' ? 'White' : 'Black')

export function useGame() {
  const ref = useRef(null)
  ref.current ??= new Chess()
  const chess = ref.current

  const [tc, setTc] = useState(TIME_CONTROLS[3])
  const [times, setTimes] = useState(() => fresh(TIME_CONTROLS[3]))
  const [history, setHistory] = useState([])
  const [result, setResult] = useState(null) // { title, reason, winner, mate }
  const clock = useRef(times)
  const since = useRef(null) // when the side to move started thinking
const [selectedTimeControl, setSelectedTimeControl] = useState(TIME_CONTROLS[3])
  const turn = chess.turn()
  const running = history.length > 1 && !result

  function updateClock() {
    if (since.current === null) return
    const now = performance.now()
    const side = chess.turn()
    clock.current = { ...clock.current, [side]: Math.max(0, clock.current[side] - (now - since.current)) }
    since.current = now
    setTimes(clock.current)
  }

  function finish(next) {
    since.current = null
    setResult(next)
    if (!next.mate) playSound('end')
  }

  function flagFall() {
    const loser = chess.turn()
    const winner = loser === 'w' ? 'b' : 'w'
    const bareKing = chess.board().flat().filter((p) => p?.color === winner).length === 1
    finish(
      bareKing
        ? { title: 'Draw', reason: 'time ran out, but no mating material' }
        : { title: `${colorName(winner)} wins`, reason: 'on time', winner },
    )
  }

  useEffect(() => {
    if (!running) return
    let warned = false
    const id = setInterval(() => {
      updateClock()
      const left = clock.current[chess.turn()]
      if (left === 0) flagFall()
      else if (left < 10000 && !warned) {
        warned = true
        playSound('low')
      }
    }, 100)
    return () => clearInterval(id)
  })

  // returns the move, or null if it is not allowed
  function move(from, to, promotion) {
    if (result) return null
    updateClock()
    if (history.length > 0 && clock.current[chess.turn()] === 0) {
      flagFall()
      return null
    }
    let made
    try {
      made = chess.move({ from, to, promotion })
    } catch {
      return null
    }
    if (history.length > 0) {
      clock.current = { ...clock.current, [made.color]: clock.current[made.color] + tc.inc * 1000 }
      setTimes(clock.current)
    }
    since.current = performance.now()
    setHistory(chess.history({ verbose: true }))

    if (chess.isCheckmate()) {
      finish({ title: `${colorName(made.color)} wins`, reason: 'by checkmate', winner: made.color, mate: made })
    } else if (chess.isDraw() || chess.isStalemate()) {
      playSound('move')
      finish({ title: 'Draw', reason: chess.isStalemate() ? 'by stalemate' : 'by the rules' })
    } else if (chess.isCheck()) playSound('check')
    else if (made.promotion) playSound('promote')
    else if (made.isKingsideCastle() || made.isQueensideCastle()) playSound('castle')
    else if (made.captured) playSound('capture')
    else playSound('move')
    return made
  }
function syncPosition(fen, moves = []) {
  try {
    chess.load(fen)
    setHistory(moves)
    since.current = null

    if (chess.isCheckmate()) {
      const lastMove = moves[moves.length - 1]
      const winner = chess.turn() === 'w' ? 'b' : 'w'

      setResult({
        title: `${colorName(winner)} wins`,
        reason: 'by checkmate',
        winner,
        mate: lastMove,
      })
    } else if (chess.isDraw() || chess.isStalemate()) {
      setResult({
        title: 'Draw',
        reason: chess.isStalemate() ? 'by stalemate' : 'by the rules',
      })
    } else {
      setResult(null)
    }

    return true
  } catch (error) {
    console.error('Unable to sync chess position:', error)
    return false
  }
}
  function newGame(next = tc) {
    chess.reset()
    since.current = null
    clock.current = fresh(next)
    setTc(next)
    setTimes(clock.current)
    setHistory([])
    setResult(null)
    playSound('start')
  }

 return {
  chess, history, turn, times, tc, result, move, newGame, syncPosition,
    resign: () => finish({ title: `${colorName(turn === 'w' ? 'b' : 'w')} wins`, reason: 'by resignation', winner: turn === 'w' ? 'b' : 'w' }),
    agreeDraw: () => finish({ title: 'Draw', reason: 'by agreement' }),
  }
}
