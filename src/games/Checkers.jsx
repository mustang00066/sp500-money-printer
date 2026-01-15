import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const Checkers = ({ isActive }) => {
  const initBoard = () => {
    const b = Array(8).fill(null).map(() => Array(8).fill(null));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) b[r][c] = { player: 'black', king: false };
      }
    }
    for (let r = 5; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) b[r][c] = { player: 'red', king: false };
      }
    }
    return b;
  };

  const [board, setBoard] = useState(initBoard);
  const [turn, setTurn] = useState('red');
  const [selected, setSelected] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [winner, setWinner] = useState(null);
  const [started, setStarted] = useState(false);
  const [scores, setScores] = useState({ red: 12, black: 12 });

  const getValidMoves = useCallback((r, c, b, mustCapture = false) => {
    const piece = b[r][c];
    if (!piece) return [];

    const moves = [];
    const dirs = piece.king
      ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
      : piece.player === 'red'
        ? [[-1, -1], [-1, 1]]
        : [[1, -1], [1, 1]];

    // Check captures first
    for (const [dr, dc] of dirs) {
      const nr = r + dr * 2;
      const nc = c + dc * 2;
      const jr = r + dr;
      const jc = c + dc;

      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !b[nr][nc]) {
        const jumped = b[jr][jc];
        if (jumped && jumped.player !== piece.player) {
          moves.push({ r: nr, c: nc, capture: { r: jr, c: jc } });
        }
      }
    }

    // If no captures required, add regular moves
    if (!mustCapture && moves.length === 0) {
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !b[nr][nc]) {
          moves.push({ r: nr, c: nc });
        }
      }
    }

    return moves;
  }, []);

  const hasCaptures = useCallback((player, b) => {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c]?.player === player) {
          const moves = getValidMoves(r, c, b, true);
          if (moves.length > 0) return true;
        }
      }
    }
    return false;
  }, [getValidMoves]);

  const checkWinner = useCallback((b) => {
    let redCount = 0, blackCount = 0;
    let redCanMove = false, blackCanMove = false;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c]?.player === 'red') {
          redCount++;
          if (getValidMoves(r, c, b).length > 0) redCanMove = true;
        }
        if (b[r][c]?.player === 'black') {
          blackCount++;
          if (getValidMoves(r, c, b).length > 0) blackCanMove = true;
        }
      }
    }

    if (redCount === 0 || !redCanMove) return 'black';
    if (blackCount === 0 || !blackCanMove) return 'red';
    return null;
  }, [getValidMoves]);

  const selectPiece = (r, c) => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (winner) {
      resetGame();
      return;
    }

    const piece = board[r][c];

    // If clicking on a valid move destination
    if (selected && validMoves.some(m => m.r === r && m.c === c)) {
      const move = validMoves.find(m => m.r === r && m.c === c);
      makeMove(selected.r, selected.c, move);
      return;
    }

    // If clicking on own piece
    if (piece?.player === turn) {
      const mustCapture = hasCaptures(turn, board);
      const moves = getValidMoves(r, c, board, mustCapture);

      if (mustCapture && moves.length === 0) {
        sounds.wrong();
        return;
      }

      setSelected({ r, c });
      setValidMoves(moves);
      sounds.tap();
    }
  };

  const makeMove = (fromR, fromC, move) => {
    const newBoard = board.map(row => row.map(cell => cell ? { ...cell } : null));
    const piece = { ...newBoard[fromR][fromC] };

    newBoard[fromR][fromC] = null;
    newBoard[move.r][move.c] = piece;

    // King promotion
    if ((piece.player === 'red' && move.r === 0) || (piece.player === 'black' && move.r === 7)) {
      piece.king = true;
      newBoard[move.r][move.c] = piece;
      sounds.powerUp();
    }

    // Handle capture
    if (move.capture) {
      newBoard[move.capture.r][move.capture.c] = null;
      sounds.hit();

      const newScores = { ...scores };
      newScores[turn === 'red' ? 'black' : 'red']--;
      setScores(newScores);

      // Check for chain captures
      const chainMoves = getValidMoves(move.r, move.c, newBoard, true);
      if (chainMoves.length > 0) {
        setBoard(newBoard);
        setSelected({ r: move.r, c: move.c });
        setValidMoves(chainMoves);
        return;
      }
    } else {
      sounds.tap();
    }

    setBoard(newBoard);
    setSelected(null);
    setValidMoves([]);

    const w = checkWinner(newBoard);
    if (w) {
      setWinner(w);
      sounds.victory();
    } else {
      setTurn(turn === 'red' ? 'black' : 'red');
    }
  };

  const resetGame = () => {
    setBoard(initBoard());
    setTurn('red');
    setSelected(null);
    setValidMoves([]);
    setWinner(null);
    setScores({ red: 12, black: 12 });
    setStarted(true);
    sounds.start();
  };

  const isValidMove = (r, c) => validMoves.some(m => m.r === r && m.c === c);
  const isSelected = (r, c) => selected?.r === r && selected?.c === c;

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(135deg, #4a2c2a 0%, #2d1b1a 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#f0d9b5', marginBottom: 20 }}>CHECKERS</div>
            <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
              <div style={{
                width: 40,
                height: 40,
                background: 'radial-gradient(circle at 30% 30%, #ff6b6b, #c0392b)',
                borderRadius: '50%',
                border: '3px solid #e74c3c',
                boxShadow: '0 4px 8px rgba(0,0,0,0.4)'
              }} />
              <div style={{ color: 'white', fontSize: 20 }}>VS</div>
              <div style={{
                width: 40,
                height: 40,
                background: 'radial-gradient(circle at 30% 30%, #333, #111)',
                borderRadius: '50%',
                border: '3px solid #444',
                boxShadow: '0 4px 8px rgba(0,0,0,0.4)'
              }} />
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 16 }}>
              2 PLAYER - TAKE TURNS
            </div>
            <div
              onClick={() => { setStarted(true); sounds.start(); }}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}
            >
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Score display */}
          <div style={{
            display: 'flex',
            gap: 40,
            marginBottom: 12,
            background: 'rgba(0,0,0,0.4)',
            padding: '8px 20px',
            borderRadius: 8
          }}>
            <div style={{
              color: '#ef4444',
              textAlign: 'center',
              opacity: turn === 'red' && !winner ? 1 : 0.5,
              transition: 'opacity 0.3s'
            }}>
              <div style={{ fontSize: 10 }}>RED</div>
              <div style={{ fontSize: 18, fontWeight: 'bold' }}>{scores.red}</div>
            </div>
            <div style={{
              color: '#888',
              textAlign: 'center',
              opacity: turn === 'black' && !winner ? 1 : 0.5,
              transition: 'opacity 0.3s'
            }}>
              <div style={{ fontSize: 10 }}>BLACK</div>
              <div style={{ fontSize: 18, fontWeight: 'bold' }}>{scores.black}</div>
            </div>
          </div>

          {/* Turn indicator */}
          <div style={{ color: 'white', fontSize: 12, marginBottom: 8 }}>
            {winner ? `${winner.toUpperCase()} WINS!` : `${turn.toUpperCase()}'S TURN`}
          </div>

          {/* Board */}
          <div style={{
            background: '#5c3d2e',
            padding: 6,
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
          }}>
            {board.map((row, r) => (
              <div key={r} style={{ display: 'flex' }}>
                {row.map((cell, c) => {
                  const isDark = (r + c) % 2 === 1;
                  return (
                    <div
                      key={c}
                      onClick={() => selectPiece(r, c)}
                      style={{
                        width: 38,
                        height: 38,
                        background: isDark
                          ? isValidMove(r, c)
                            ? '#4ade80'
                            : isSelected(r, c)
                              ? '#60a5fa'
                              : '#769656'
                          : '#eeeed2',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: isDark ? 'pointer' : 'default',
                        position: 'relative'
                      }}
                    >
                      {cell && (
                        <div style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          background: cell.player === 'red'
                            ? 'radial-gradient(circle at 30% 30%, #ff6b6b, #c0392b)'
                            : 'radial-gradient(circle at 30% 30%, #444, #111)',
                          border: `3px solid ${cell.player === 'red' ? '#e74c3c' : '#555'}`,
                          boxShadow: isSelected(r, c)
                            ? '0 0 12px #60a5fa, 0 4px 8px rgba(0,0,0,0.4)'
                            : '0 4px 8px rgba(0,0,0,0.4)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'transform 0.2s',
                          transform: isSelected(r, c) ? 'scale(1.1)' : 'scale(1)'
                        }}>
                          {cell.king && (
                            <div style={{
                              color: '#ffd700',
                              fontSize: 16,
                              fontWeight: 'bold',
                              textShadow: '0 1px 2px rgba(0,0,0,0.5)'
                            }}>
                              K
                            </div>
                          )}
                        </div>
                      )}
                      {isValidMove(r, c) && !cell && (
                        <div style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: 'rgba(74, 222, 128, 0.8)',
                          boxShadow: '0 0 8px rgba(74, 222, 128, 0.5)'
                        }} />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Winner overlay */}
      {winner && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.8)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: winner === 'red' ? '#ef4444' : '#888',
              marginBottom: 12
            }}>
              {winner.toUpperCase()} WINS!
            </div>
            <div style={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              background: winner === 'red'
                ? 'radial-gradient(circle at 30% 30%, #ff6b6b, #c0392b)'
                : 'radial-gradient(circle at 30% 30%, #444, #111)',
              margin: '0 auto 16px',
              boxShadow: '0 0 20px ' + (winner === 'red' ? '#ef4444' : '#888')
            }} />
            <div
              onClick={resetGame}
              style={{ fontSize: 12, color: '#4F4', padding: '10px 20px', border: '2px solid #4F4', cursor: 'pointer' }}
            >
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkers;
