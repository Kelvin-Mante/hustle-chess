import { createElement } from 'react'
import { defaultPieces } from 'react-chessboard'
import boardImage from './assets/board.jpg'

// White pieces use ivory; black pieces use ebony.
export const pieces = Object.fromEntries(
  Object.entries(defaultPieces).map(([name, Piece]) => [
    name,
    (props) =>
      createElement(Piece, {
        ...props,
        fill: name.startsWith('w') ? 'url(#ivory)' : 'url(#ebony)',
      }),
  ]),
)

export const boardTheme = {
  pieces,
  boardStyle: {
    backgroundImage: `url(${boardImage})`,
    backgroundSize: '100% 100%',
  },
  darkSquareStyle: {
    backgroundColor: 'transparent',
  },
  lightSquareStyle: {
    backgroundColor: 'transparent',
  },
  darkSquareNotationStyle: {
    color: '#f0d7b0',
    fontWeight: 700,
  },
  lightSquareNotationStyle: {
    color: '#7a4a2a',
    fontWeight: 700,
  },
}