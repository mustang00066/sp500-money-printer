import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const TicTacToe = ({ isActive }) => {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isX, setIsX] = useState(true);
  const [winner, setWinner] = useState(null);
  const [started, setStarted] = useState(false);
  const [scores, setScores] = useState({ X: 0, O: 0 });
  const [winLine, setWinLine] = useState(null);

  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  const check = useCallback((b) => {
    for (let i = 0; i < lines.length; i++) {
      const [a, b2, c] = lines[i];
      if (b[a] && b[a] === b[b2] && b[a] === b[c]) {
        return { winner: b[a], line: i };
      }
    }
    return null;
  }, []);

  const click = (i) => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (board[i] || winner) return;

    const n = [...board];
    n[i] = isX ? 'X' : 'O';
    setBoard(n);
    sounds.tap();

    const result = check(n);
    if (result) {
      setWinner(result.winner);
      setWinLine(result.line);
      setScores(s => ({ ...s, [result.winner]: s[result.winner] + 1 }));
      sounds.levelUp();
    } else if (n.every(c => c)) {
      setWinner('draw');
      sounds.gameOver();
    } else {
      setIsX(!isX);
    }
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setIsX(true);
    setWinner(null);
    setWinLine(null);
    sounds.tap();
  };

  // Render X mark with 3D effect
  const renderX = () => (
    <div style={{ width: 50, height: 50, position: 'relative' }}>
      {/* X shadow */}
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          width: 40,
          height: 8,
          background: 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)',
          borderRadius: 4,
          transform: 'rotate(45deg)',
          boxShadow: '0 4px 8px rgba(59,130,246,0.5), inset 0 2px 2px rgba(255,255,255,0.3)',
        }} />
      </div>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          width: 40,
          height: 8,
          background: 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)',
          borderRadius: 4,
          transform: 'rotate(-45deg)',
          boxShadow: '0 4px 8px rgba(59,130,246,0.5), inset 0 2px 2px rgba(255,255,255,0.3)',
        }} />
      </div>
    </div>
  );

  // Render O mark with 3D effect
  const renderO = () => (
    <div style={{
      width: 42,
      height: 42,
      borderRadius: '50%',
      border: '8px solid transparent',
      background: `
        linear-gradient(#334155, #334155) padding-box,
        linear-gradient(135deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%) border-box
      `,
      boxShadow: '0 4px 12px rgba(239,68,68,0.5), inset 0 2px 4px rgba(0,0,0,0.2)',
    }} />
  );

  const renderMark = (mark) => {
    if (mark === 'X') return renderX();
    if (mark === 'O') return renderO();
    return null;
  };

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 50%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Background decorations */}
      {[...Array(20)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 37) % 100}%`,
          top: `${(i * 61) % 100}%`,
          width: 3,
          height: 3,
          background: 'white',
          borderRadius: '50%',
          opacity: 0.1,
        }} />
      ))}

      {/* Score display */}
      <div style={{
        display: 'flex',
        gap: 40,
        marginBottom: 20,
      }}>
        <div style={{
          textAlign: 'center',
          opacity: isX && !winner ? 1 : 0.5,
          transition: 'opacity 0.3s',
        }}>
          <div style={{
            width: 60,
            height: 60,
            background: 'rgba(59,130,246,0.2)',
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8,
            border: isX && !winner ? '2px solid #3b82f6' : '2px solid transparent',
            boxShadow: isX && !winner ? '0 0 20px rgba(59,130,246,0.3)' : 'none',
          }}>
            <div style={{ transform: 'scale(0.6)' }}>{renderX()}</div>
          </div>
          <div style={{ color: '#3b82f6', fontSize: 24, fontWeight: 'bold' }}>{scores.X}</div>
        </div>
        <div style={{
          textAlign: 'center',
          opacity: !isX && !winner ? 1 : 0.5,
          transition: 'opacity 0.3s',
        }}>
          <div style={{
            width: 60,
            height: 60,
            background: 'rgba(239,68,68,0.2)',
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8,
            border: !isX && !winner ? '2px solid #ef4444' : '2px solid transparent',
            boxShadow: !isX && !winner ? '0 0 20px rgba(239,68,68,0.3)' : 'none',
          }}>
            <div style={{ transform: 'scale(0.6)' }}>{renderO()}</div>
          </div>
          <div style={{ color: '#ef4444', fontSize: 24, fontWeight: 'bold' }}>{scores.O}</div>
        </div>
      </div>

      {/* Status */}
      <div style={{
        color: winner
          ? winner === 'draw' ? '#fbbf24' : winner === 'X' ? '#3b82f6' : '#ef4444'
          : 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 20,
        height: 24,
        textShadow: winner && winner !== 'draw' ? `0 0 20px ${winner === 'X' ? 'rgba(59,130,246,0.5)' : 'rgba(239,68,68,0.5)'}` : 'none',
      }}>
        {winner
          ? winner === 'draw'
            ? "IT'S A DRAW!"
            : `${winner} WINS!`
          : started
            ? `${isX ? 'X' : 'O'}'s TURN`
            : ''
        }
      </div>

      {/* Board */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 10,
        padding: 12,
        background: 'rgba(30,41,59,0.8)',
        borderRadius: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
      }}>
        {board.map((c, i) => {
          const isWinCell = winLine !== null && lines[winLine].includes(i);
          return (
            <div
              key={i}
              onClick={() => click(i)}
              style={{
                width: 80,
                height: 80,
                background: isWinCell
                  ? 'linear-gradient(135deg, rgba(34,197,94,0.3), rgba(34,197,94,0.1))'
                  : 'linear-gradient(135deg, #334155, #475569)',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: c || winner ? 'default' : 'pointer',
                border: isWinCell ? '2px solid #22c55e' : '2px solid rgba(255,255,255,0.1)',
                boxShadow: isWinCell
                  ? '0 0 20px rgba(34,197,94,0.3), inset 0 2px 4px rgba(255,255,255,0.1)'
                  : 'inset 0 2px 4px rgba(255,255,255,0.1), inset 0 -2px 4px rgba(0,0,0,0.1)',
                transition: 'all 0.2s',
                transform: isWinCell ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              {renderMark(c)}
            </div>
          );
        })}
      </div>

      {/* Play again button */}
      {(winner || board.every(c => c)) && (
        <button
          onClick={reset}
          style={{
            marginTop: 24,
            background: 'linear-gradient(180deg, #22c55e 0%, #16a34a 100%)',
            color: 'white',
            padding: '14px 36px',
            borderRadius: 12,
            fontWeight: 'bold',
            border: 'none',
            cursor: 'pointer',
            fontSize: 14,
            boxShadow: '0 4px 15px rgba(34,197,94,0.4)',
          }}
        >
          PLAY AGAIN
        </button>
      )}

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#fff',
              marginBottom: 24,
              textShadow: '0 2px 4px rgba(0,0,0,0.3)',
            }}>
              TIC TAC TOE
            </div>
            <div style={{ display: 'flex', gap: 24, marginBottom: 24, alignItems: 'center' }}>
              <div style={{ transform: 'scale(0.8)' }}>{renderX()}</div>
              <div style={{ color: '#666', fontSize: 24 }}>VS</div>
              <div style={{ transform: 'scale(0.8)' }}>{renderO()}</div>
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              2 PLAYER CLASSIC GAME
            </div>
            <div
              onClick={() => { setStarted(true); sounds.start(); }}
              style={{
                fontSize: 14,
                color: '#22c55e',
                padding: '14px 28px',
                border: '2px solid #22c55e',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              TAP TO START
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicTacToe;
