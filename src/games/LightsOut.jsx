import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const LightsOut = ({ isActive }) => {
  const generatePuzzle = useCallback(() => {
    const g = Array(25).fill(false);
    for (let i = 0; i < 8; i++) {
      const idx = Math.floor(Math.random() * 25);
      const r = Math.floor(idx / 5), c = idx % 5;
      [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) {
          g[nr * 5 + nc] = !g[nr * 5 + nc];
        }
      });
    }
    return g;
  }, []);

  const [grid, setGrid] = useState(() => generatePuzzle());
  const [moves, setMoves] = useState(0);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(null);

  const resetGame = useCallback(() => {
    setGrid(generatePuzzle());
    setMoves(0);
    setStarted(true);
    sounds.start();
  }, [generatePuzzle]);

  const click = (idx) => {
    if (!started) return;

    const n = [...grid];
    const r = Math.floor(idx / 5), c = idx % 5;

    [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) {
        n[nr * 5 + nc] = !n[nr * 5 + nc];
      }
    });

    setGrid(n);
    setMoves(m => m + 1);
    sounds.tap();

    if (n.every(c => !c)) {
      setBest(b => b === null ? moves + 1 : Math.min(b, moves + 1));
      sounds.levelUp();
    }
  };

  const won = grid.every(c => !c);
  const lightsOn = grid.filter(c => c).length;

  // Render light bulb
  const renderLight = (on, idx) => (
    <div
      key={idx}
      onClick={() => click(idx)}
      style={{
        width: 52,
        height: 52,
        borderRadius: 12,
        cursor: 'pointer',
        position: 'relative',
        background: on
          ? 'linear-gradient(180deg, #fef9c3 0%, #fde047 30%, #facc15 70%, #eab308 100%)'
          : 'linear-gradient(180deg, #4b5563 0%, #374151 50%, #1f2937 100%)',
        boxShadow: on
          ? '0 0 30px rgba(250,204,21,0.8), 0 0 60px rgba(250,204,21,0.4), inset 0 2px 4px rgba(255,255,255,0.5)'
          : 'inset 0 2px 4px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.3)',
        transition: 'all 0.15s ease-out',
        transform: on ? 'scale(1.02)' : 'scale(1)',
      }}
    >
      {/* Bulb filament/center */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 20,
        height: 20,
        borderRadius: '50%',
        background: on
          ? 'radial-gradient(circle at 40% 40%, #fff 0%, #fef08a 50%, #fbbf24 100%)'
          : 'radial-gradient(circle at 40% 40%, #6b7280 0%, #4b5563 100%)',
        boxShadow: on ? '0 0 15px rgba(255,255,255,0.8)' : 'inset 0 1px 2px rgba(0,0,0,0.3)',
      }} />
      {/* Shine effect */}
      {on && (
        <div style={{
          position: 'absolute',
          top: 6,
          left: 8,
          width: 12,
          height: 8,
          background: 'rgba(255,255,255,0.6)',
          borderRadius: '50%',
          transform: 'rotate(-20deg)',
        }} />
      )}
    </div>
  );

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Background glow effect */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 400,
        height: 400,
        background: lightsOn > 0
          ? `radial-gradient(circle, rgba(250,204,21,${0.1 + lightsOn * 0.02}) 0%, transparent 70%)`
          : 'transparent',
        pointerEvents: 'none',
      }} />

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#facc15',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(250,204,21,0.5)',
            }}>
              LIGHTS OUT
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 6,
              marginBottom: 24,
              padding: 8,
              background: 'rgba(30,41,59,0.8)',
              borderRadius: 12,
            }}>
              {[1, 0, 1, 0, 1, 0, 1, 0, 1].map((on, i) => (
                <div key={i} style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: on
                    ? 'radial-gradient(circle at 40% 40%, #fef9c3, #facc15)'
                    : 'linear-gradient(180deg, #4b5563, #374151)',
                  boxShadow: on ? '0 0 10px rgba(250,204,21,0.6)' : 'inset 0 1px 2px rgba(0,0,0,0.3)',
                }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              TAP TO TOGGLE - TURN ALL LIGHTS OFF
            </div>
            <div
              onClick={resetGame}
              style={{
                fontSize: 14,
                color: '#22c55e',
                padding: '14px 28px',
                border: '2px solid #22c55e',
                borderRadius: 8,
                cursor: 'pointer',
                boxShadow: '0 0 20px rgba(34,197,94,0.3)',
              }}
            >
              TAP TO START
            </div>
            {best !== null && (
              <div style={{ fontSize: 14, color: '#facc15', marginTop: 16 }}>
                BEST: {best} moves
              </div>
            )}
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Stats */}
          <div style={{
            display: 'flex',
            gap: 20,
            marginBottom: 20,
          }}>
            <div style={{
              background: 'rgba(0,0,0,0.4)',
              padding: '10px 20px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.1)',
            }}>
              <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, textAlign: 'center' }}>MOVES</div>
              <div style={{ color: 'white', fontSize: 24, fontWeight: 'bold', textAlign: 'center' }}>{moves}</div>
            </div>
            <div style={{
              background: 'rgba(250,204,21,0.2)',
              padding: '10px 20px',
              borderRadius: 12,
              border: '1px solid rgba(250,204,21,0.3)',
            }}>
              <div style={{ color: 'rgba(250,204,21,0.7)', fontSize: 10, textAlign: 'center' }}>LIGHTS</div>
              <div style={{ color: '#facc15', fontSize: 24, fontWeight: 'bold', textAlign: 'center' }}>{lightsOn}</div>
            </div>
          </div>

          <div style={{
            color: '#9ca3af',
            fontSize: 12,
            marginBottom: 16,
            background: 'rgba(0,0,0,0.3)',
            padding: '6px 12px',
            borderRadius: 8,
          }}>
            Tap to toggle adjacent lights!
          </div>

          {/* Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 10,
            padding: 16,
            background: 'linear-gradient(180deg, rgba(30,41,59,0.8), rgba(15,23,42,0.8))',
            borderRadius: 16,
            boxShadow: '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
            border: '2px solid rgba(255,255,255,0.05)',
          }}>
            {grid.map((on, i) => renderLight(on, i))}
          </div>

          {/* Win overlay */}
          {won && (
            <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
              <div className="overlay-content">
                <div style={{
                  fontSize: 36,
                  color: '#22c55e',
                  marginBottom: 16,
                  textShadow: '0 0 20px rgba(34,197,94,0.5)',
                }}>
                  YOU WIN!
                </div>
                <div style={{
                  fontSize: 20,
                  color: '#888',
                  marginBottom: 4,
                }}>
                  MOVES
                </div>
                <div style={{
                  fontSize: 48,
                  color: '#fff',
                  fontWeight: 'bold',
                  marginBottom: 8,
                }}>
                  {moves}
                </div>
                {moves <= best && (
                  <div style={{
                    color: '#facc15',
                    fontSize: 16,
                    marginBottom: 16,
                    textShadow: '0 0 10px rgba(250,204,21,0.5)',
                  }}>
                    {moves === best ? 'MATCHED BEST!' : 'NEW BEST!'}
                  </div>
                )}
                <div
                  onClick={resetGame}
                  style={{
                    fontSize: 14,
                    marginTop: 12,
                    color: '#60a5fa',
                    padding: '12px 24px',
                    border: '2px solid #60a5fa',
                    borderRadius: 8,
                    cursor: 'pointer',
                  }}
                >
                  PLAY AGAIN
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LightsOut;
