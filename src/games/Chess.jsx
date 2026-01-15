import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const PIECES = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
};

const INITIAL_BOARD = [
  ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
  ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
  ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
];

const Chess = ({ isActive }) => {
  const [board, setBoard] = useState(INITIAL_BOARD.map(r => [...r]));
  const [selected, setSelected] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [turn, setTurn] = useState('white');
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState(null);
  const [aiLevel, setAiLevel] = useState(1);
  const [playerWins, setPlayerWins] = useState(0);
  const [thinking, setThinking] = useState(false);

  const isWhite = (piece) => piece && piece === piece.toUpperCase();
  const isBlack = (piece) => piece && piece === piece.toLowerCase();

  const getPieceValue = (piece) => {
    const values = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
    return values[piece?.toLowerCase()] || 0;
  };

  const getValidMoves = useCallback((board, row, col) => {
    const piece = board[row][col];
    if (!piece) return [];

    const moves = [];
    const white = isWhite(piece);
    const type = piece.toLowerCase();

    const addMove = (r, c) => {
      if (r < 0 || r > 7 || c < 0 || c > 7) return false;
      const target = board[r][c];
      if (target && isWhite(target) === white) return false;
      moves.push([r, c]);
      return !target;
    };

    const addLine = (dr, dc) => {
      for (let i = 1; i < 8; i++) {
        if (!addMove(row + dr * i, col + dc * i)) break;
      }
    };

    switch (type) {
      case 'p':
        const dir = white ? -1 : 1;
        const startRow = white ? 6 : 1;
        if (!board[row + dir]?.[col]) {
          moves.push([row + dir, col]);
          if (row === startRow && !board[row + dir * 2]?.[col]) {
            moves.push([row + dir * 2, col]);
          }
        }
        // Captures
        [-1, 1].forEach(dc => {
          const target = board[row + dir]?.[col + dc];
          if (target && isWhite(target) !== white) {
            moves.push([row + dir, col + dc]);
          }
        });
        break;
      case 'n':
        [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc]) => addMove(row+dr, col+dc));
        break;
      case 'b':
        [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,dc]) => addLine(dr, dc));
        break;
      case 'r':
        [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => addLine(dr, dc));
        break;
      case 'q':
        [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => addLine(dr, dc));
        break;
      case 'k':
        [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => addMove(row+dr, col+dc));
        break;
    }

    return moves;
  }, []);

  const getAllMoves = useCallback((board, forWhite) => {
    const moves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && isWhite(piece) === forWhite) {
          const pieceMoves = getValidMoves(board, r, c);
          pieceMoves.forEach(([tr, tc]) => {
            moves.push({ from: [r, c], to: [tr, tc], piece });
          });
        }
      }
    }
    return moves;
  }, [getValidMoves]);

  const evaluateBoard = useCallback((board) => {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece) {
          const value = getPieceValue(piece);
          score += isWhite(piece) ? -value : value;
          // Position bonus for center control
          const centerBonus = (3.5 - Math.abs(3.5 - c)) * 0.1 + (3.5 - Math.abs(3.5 - r)) * 0.1;
          score += isWhite(piece) ? -centerBonus : centerBonus;
        }
      }
    }
    return score;
  }, []);

  const makeMove = useCallback((board, from, to) => {
    const newBoard = board.map(r => [...r]);
    const [fr, fc] = from;
    const [tr, tc] = to;
    const piece = newBoard[fr][fc];

    newBoard[tr][tc] = piece;
    newBoard[fr][fc] = null;

    // Pawn promotion
    if (piece?.toLowerCase() === 'p' && (tr === 0 || tr === 7)) {
      newBoard[tr][tc] = isWhite(piece) ? 'Q' : 'q';
    }

    return newBoard;
  }, []);

  const minimax = useCallback((board, depth, alpha, beta, maximizing) => {
    if (depth === 0) return evaluateBoard(board);

    const moves = getAllMoves(board, !maximizing);

    if (moves.length === 0) return maximizing ? -1000 : 1000;

    if (maximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const newBoard = makeMove(board, move.from, move.to);
        const eval_ = minimax(newBoard, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, eval_);
        alpha = Math.max(alpha, eval_);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const newBoard = makeMove(board, move.from, move.to);
        const eval_ = minimax(newBoard, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, eval_);
        beta = Math.min(beta, eval_);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }, [evaluateBoard, getAllMoves, makeMove]);

  const aiMove = useCallback((currentBoard) => {
    const moves = getAllMoves(currentBoard, false);
    if (moves.length === 0) return null;

    // AI difficulty: depth increases with level
    const depth = Math.min(aiLevel, 3);

    // Add randomness for lower levels
    const randomFactor = Math.max(0, 4 - aiLevel) * 0.3;

    let bestMove = null;
    let bestScore = -Infinity;

    for (const move of moves) {
      const newBoard = makeMove(currentBoard, move.from, move.to);
      let score = minimax(newBoard, depth, -Infinity, Infinity, false);

      // Add randomness for easier difficulty
      score += (Math.random() - 0.5) * randomFactor * 10;

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }, [getAllMoves, makeMove, minimax, aiLevel]);

  const checkGameEnd = useCallback((board, forWhite) => {
    // Check if king exists
    let kingFound = false;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if ((forWhite && piece === 'K') || (!forWhite && piece === 'k')) {
          kingFound = true;
          break;
        }
      }
    }
    if (!kingFound) return true;

    // Check if any moves available
    const moves = getAllMoves(board, forWhite);
    return moves.length === 0;
  }, [getAllMoves]);

  const handleSquareClick = (row, col) => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (gameOver || turn !== 'white' || thinking) return;

    const piece = board[row][col];

    if (selected) {
      const [sr, sc] = selected;
      const isValidMove = validMoves.some(([r, c]) => r === row && c === col);

      if (isValidMove) {
        const newBoard = makeMove(board, [sr, sc], [row, col]);
        setBoard(newBoard);
        setSelected(null);
        setValidMoves([]);

        if (board[row][col]) sounds.collect();
        else sounds.tap();

        // Check if black king captured
        if (checkGameEnd(newBoard, false)) {
          setGameOver(true);
          setWinner('white');
          setPlayerWins(w => w + 1);
          setAiLevel(l => Math.min(l + 1, 5));
          sounds.victory();
          return;
        }

        setTurn('black');
        setThinking(true);

        // AI move after delay
        setTimeout(() => {
          const move = aiMove(newBoard);
          if (move) {
            const aiBoard = makeMove(newBoard, move.from, move.to);
            setBoard(aiBoard);
            sounds.tap();

            if (checkGameEnd(aiBoard, true)) {
              setGameOver(true);
              setWinner('black');
              setAiLevel(l => Math.max(l - 1, 1));
              sounds.gameOver();
            }
          }
          setTurn('white');
          setThinking(false);
        }, 500);
      } else {
        setSelected(null);
        setValidMoves([]);
      }
    } else if (piece && isWhite(piece)) {
      setSelected([row, col]);
      setValidMoves(getValidMoves(board, row, col));
      sounds.tap();
    }
  };

  const resetGame = () => {
    setBoard(INITIAL_BOARD.map(r => [...r]));
    setSelected(null);
    setValidMoves([]);
    setTurn('white');
    setGameOver(false);
    setWinner(null);
    setThinking(false);
    setStarted(true);
    sounds.start();
  };

  return (
    <div className="game-container" style={{
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 10
    }}>
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#f59e0b', marginBottom: 20 }}>CHESS</div>
            <div style={{ fontSize: 48, marginBottom: 16 }}>♔♚</div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>
              ADAPTIVE AI - GETS HARDER AS YOU WIN
            </div>
            <div style={{ fontSize: 10, color: '#666', marginBottom: 16 }}>
              AI Level: {aiLevel} | Wins: {playerWins}
            </div>
            <div onClick={() => { setStarted(true); sounds.start(); }}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            padding: '0 10px',
            marginBottom: 8,
            color: 'white',
            fontSize: 11
          }}>
            <span>Level: {aiLevel}</span>
            <span style={{ color: thinking ? '#f59e0b' : (turn === 'white' ? '#4ade80' : '#888') }}>
              {thinking ? 'Thinking...' : (turn === 'white' ? 'Your turn' : 'AI turn')}
            </span>
            <span>Wins: {playerWins}</span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 1fr)',
            gap: 0,
            width: 320,
            height: 320,
            border: '3px solid #78350f',
            borderRadius: 4,
            overflow: 'hidden',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)'
          }}>
            {board.map((row, r) =>
              row.map((piece, c) => {
                const isLight = (r + c) % 2 === 0;
                const isSelected = selected && selected[0] === r && selected[1] === c;
                const isValid = validMoves.some(([vr, vc]) => vr === r && vc === c);

                return (
                  <div
                    key={`${r}-${c}`}
                    onClick={() => handleSquareClick(r, c)}
                    style={{
                      width: 40,
                      height: 40,
                      background: isSelected
                        ? '#22c55e'
                        : isValid
                          ? (piece ? '#ef4444' : '#3b82f6')
                          : isLight
                            ? '#d4a574'
                            : '#8b5a2b',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 28,
                      cursor: 'pointer',
                      transition: 'background 0.2s'
                    }}
                  >
                    {piece && (
                      <span style={{
                        color: isWhite(piece) ? '#fff' : '#1a1a1a',
                        textShadow: isWhite(piece)
                          ? '0 1px 2px rgba(0,0,0,0.8)'
                          : '0 1px 2px rgba(255,255,255,0.3)',
                        filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.3))'
                      }}>
                        {PIECES[piece]}
                      </span>
                    )}
                    {isValid && !piece && (
                      <div style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background: 'rgba(59, 130, 246, 0.6)'
                      }} />
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div style={{
            marginTop: 12,
            color: '#888',
            fontSize: 10,
            textAlign: 'center'
          }}>
            Tap piece to select, then tap destination
          </div>
        </>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: winner === 'white' ? '#22c55e' : '#ef4444',
              marginBottom: 12
            }}>
              {winner === 'white' ? 'YOU WIN!' : 'CHECKMATE'}
            </div>
            <div style={{ fontSize: 14, color: '#888', marginBottom: 8 }}>
              {winner === 'white'
                ? `AI Level increased to ${Math.min(aiLevel + 1, 5)}!`
                : `AI Level decreased to ${Math.max(aiLevel - 1, 1)}`
              }
            </div>
            <div style={{ fontSize: 12, color: '#666', marginBottom: 16 }}>
              Total Wins: {playerWins + (winner === 'white' ? 1 : 0)}
            </div>
            <div onClick={resetGame}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chess;
