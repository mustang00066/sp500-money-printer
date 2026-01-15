import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const Pong = ({ isActive }) => {
  const [p1, setP1] = useState(200);
  const [p2, setP2] = useState(200);
  const [ball, setBall] = useState({ x: 175, y: 240, dx: 4, dy: 3 });
  const [scores, setScores] = useState({ a: 0, b: 0 });
  const [started, setStarted] = useState(false);
  const [winner, setWinner] = useState(null);
  const [mode, setMode] = useState(null);
  const containerRef = useRef(null);

  const WINNING_SCORE = 5;

  const resetGame = useCallback((gameMode) => {
    setP1(200);
    setP2(200);
    setBall({ x: 175, y: 240, dx: 4, dy: 3 });
    setScores({ a: 0, b: 0 });
    setWinner(null);
    setMode(gameMode);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || !started || winner) return;

    const handleMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();

      if (mode === '2p' && e.touches) {
        for (let i = 0; i < e.touches.length; i++) {
          const touch = e.touches[i];
          const relativeY = touch.clientY - rect.top;
          const relativeX = touch.clientX - rect.left;

          if (relativeX < rect.width / 2) {
            setP1(Math.max(40, Math.min(440, relativeY)));
          } else {
            setP2(Math.max(40, Math.min(440, relativeY)));
          }
        }
        return;
      }

      const clientY = e.touches?.[0]?.clientY || e.clientY;
      const relativeY = clientY - rect.top;
      setP1(Math.max(40, Math.min(440, relativeY)));
    };

    const container = containerRef.current;
    container?.addEventListener('touchmove', handleMove, { passive: true });
    container?.addEventListener('mousemove', handleMove);

    const loop = setInterval(() => {
      setBall(b => {
        let { x, y, dx, dy } = b;
        x += dx;
        y += dy;

        if (y <= 10 || y >= 470) {
          dy = -dy;
          sounds.tap();
        }

        if (mode === 'ai') {
          setP2(p => {
            const speed = 3.5;
            if (y > p + 20) return Math.min(440, p + speed);
            if (y < p - 20) return Math.max(40, p - speed);
            return p;
          });
        }

        if (x <= 25 && x > 15 && Math.abs(y - p1) < 45) {
          dx = Math.abs(dx) * 1.02;
          dy += (y - p1) * 0.08;
          sounds.hit();
        }

        if (x >= 325 && x < 335 && Math.abs(y - p2) < 45) {
          dx = -Math.abs(dx) * 1.02;
          dy += (y - p2) * 0.08;
          sounds.hit();
        }

        if (x > 350) {
          setScores(s => {
            const newScore = { ...s, a: s.a + 1 };
            if (newScore.a >= WINNING_SCORE) {
              setWinner(mode === '2p' ? 'PLAYER 1' : 'YOU');
              sounds.victory();
            } else {
              sounds.collect();
            }
            return newScore;
          });
          return { x: 175, y: 240, dx: -4, dy: (Math.random() - 0.5) * 4 };
        }

        if (x < 0) {
          setScores(s => {
            const newScore = { ...s, b: s.b + 1 };
            if (newScore.b >= WINNING_SCORE) {
              setWinner(mode === '2p' ? 'PLAYER 2' : 'CPU');
              sounds.gameOver();
            } else {
              sounds.wrong();
            }
            return newScore;
          });
          return { x: 175, y: 240, dx: 4, dy: (Math.random() - 0.5) * 4 };
        }

        return { x, y, dx: Math.max(-10, Math.min(10, dx)), dy: Math.max(-8, Math.min(8, dy)) };
      });
    }, 16);

    return () => {
      clearInterval(loop);
      container?.removeEventListener('touchmove', handleMove);
      container?.removeEventListener('mousemove', handleMove);
    };
  }, [isActive, started, winner, p1, p2, mode]);

  const handleClick = () => {
    if (winner) {
      resetGame(mode);
    }
  };

  // Render 3D paddle
  const renderPaddle = (y, isPlayer1) => {
    const color = isPlayer1 ? '#22c55e' : '#ef4444';
    const lightColor = isPlayer1 ? '#86efac' : '#fca5a5';
    const darkColor = isPlayer1 ? '#15803d' : '#b91c1c';

    return (
      <div style={{
        position: 'absolute',
        left: isPlayer1 ? 8 : 'auto',
        right: isPlayer1 ? 'auto' : 8,
        top: y - 40,
        width: 16,
        height: 80,
      }}>
        {/* Paddle body */}
        <div style={{
          width: '100%',
          height: '100%',
          background: `linear-gradient(${isPlayer1 ? '90deg' : '-90deg'}, ${lightColor} 0%, ${color} 40%, ${darkColor} 100%)`,
          borderRadius: 8,
          boxShadow: `
            0 0 25px ${color},
            0 0 50px ${color}40,
            inset ${isPlayer1 ? '' : '-'}2px 0 4px rgba(255,255,255,0.4),
            inset ${isPlayer1 ? '-' : ''}2px 0 4px rgba(0,0,0,0.3)
          `,
        }}>
          {/* Highlight strip */}
          <div style={{
            position: 'absolute',
            top: 8,
            left: isPlayer1 ? 2 : 'auto',
            right: isPlayer1 ? 'auto' : 2,
            width: 4,
            height: 64,
            background: `linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)`,
            borderRadius: 2,
          }} />
        </div>
      </div>
    );
  };

  // Render 3D ball
  const renderBall = () => (
    <div style={{
      position: 'absolute',
      left: ball.x - 12,
      top: ball.y - 12,
      width: 24,
      height: 24,
    }}>
      <div style={{
        width: '100%',
        height: '100%',
        background: 'radial-gradient(circle at 35% 35%, #ffffff 0%, #e5e5e5 40%, #a3a3a3 80%, #737373 100%)',
        borderRadius: '50%',
        boxShadow: '0 0 20px rgba(255,255,255,0.8), 0 0 40px rgba(255,255,255,0.4), inset -3px -3px 6px rgba(0,0,0,0.2)',
      }}>
        {/* Shine */}
        <div style={{
          position: 'absolute',
          top: 4,
          left: 5,
          width: 8,
          height: 5,
          background: 'rgba(255,255,255,0.7)',
          borderRadius: '50%',
          transform: 'rotate(-30deg)',
        }} />
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0a0a0f 0%, #1a1a2e 50%, #0f0f1a 100%)',
        overflow: 'hidden',
      }}
    >
      {/* Grid lines background */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `
          linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
        `,
        backgroundSize: '30px 30px',
        pointerEvents: 'none',
      }} />

      {/* Mode selection overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 48,
              color: '#fff',
              marginBottom: 24,
              fontWeight: 'bold',
              textShadow: '0 0 20px rgba(255,255,255,0.3)',
            }}>
              PONG
            </div>
            <div style={{ display: 'flex', gap: 32, marginBottom: 24, alignItems: 'center' }}>
              <div style={{
                width: 14,
                height: 60,
                background: 'linear-gradient(90deg, #86efac, #22c55e, #15803d)',
                borderRadius: 6,
                boxShadow: '0 0 15px #22c55e',
              }} />
              <div style={{
                width: 20,
                height: 20,
                background: 'radial-gradient(circle at 35% 35%, #fff, #aaa)',
                borderRadius: '50%',
                boxShadow: '0 0 15px white',
              }} />
              <div style={{
                width: 14,
                height: 60,
                background: 'linear-gradient(-90deg, #fca5a5, #ef4444, #b91c1c)',
                borderRadius: 6,
                boxShadow: '0 0 15px #ef4444',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 28 }}>
              FIRST TO {WINNING_SCORE} WINS
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                onClick={(e) => { e.stopPropagation(); resetGame('ai'); }}
                style={{
                  fontSize: 16,
                  color: '#22c55e',
                  padding: '16px 40px',
                  border: '2px solid #22c55e',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: 'rgba(34, 197, 94, 0.1)',
                  boxShadow: '0 0 20px rgba(34,197,94,0.3)',
                }}
              >
                VS CPU
              </div>
              <div
                onClick={(e) => { e.stopPropagation(); resetGame('2p'); }}
                style={{
                  fontSize: 16,
                  color: '#60a5fa',
                  padding: '16px 40px',
                  border: '2px solid #60a5fa',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: 'rgba(96, 165, 250, 0.1)',
                  boxShadow: '0 0 20px rgba(96,165,250,0.3)',
                }}
              >
                2 PLAYERS
              </div>
            </div>

            {mode === '2p' && (
              <div style={{ fontSize: 10, color: '#888', marginTop: 16 }}>
                LEFT SIDE = P1 | RIGHT SIDE = P2
              </div>
            )}
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Score display */}
          <div style={{
            position: 'absolute',
            top: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 32,
            alignItems: 'center',
          }}>
            <div style={{
              background: 'rgba(34,197,94,0.2)',
              padding: '8px 20px',
              borderRadius: 12,
              border: '1px solid rgba(34,197,94,0.5)',
            }}>
              <span style={{
                color: '#22c55e',
                fontSize: 32,
                fontWeight: 'bold',
                textShadow: '0 0 10px rgba(34,197,94,0.5)',
              }}>
                {scores.a}
              </span>
            </div>
            <span style={{ color: '#444', fontSize: 24, fontWeight: 'bold' }}>-</span>
            <div style={{
              background: 'rgba(239,68,68,0.2)',
              padding: '8px 20px',
              borderRadius: 12,
              border: '1px solid rgba(239,68,68,0.5)',
            }}>
              <span style={{
                color: '#ef4444',
                fontSize: 32,
                fontWeight: 'bold',
                textShadow: '0 0 10px rgba(239,68,68,0.5)',
              }}>
                {scores.b}
              </span>
            </div>
          </div>

          {/* Mode indicator */}
          <div style={{
            position: 'absolute',
            top: 70,
            left: '50%',
            transform: 'translateX(-50%)',
            color: '#666',
            fontSize: 11,
            background: 'rgba(0,0,0,0.3)',
            padding: '4px 12px',
            borderRadius: 10,
          }}>
            {mode === '2p' ? '2 PLAYERS' : 'VS CPU'}
          </div>

          {/* Center line */}
          <div style={{
            position: 'absolute',
            left: '50%',
            top: 100,
            bottom: 20,
            width: 4,
            background: 'repeating-linear-gradient(to bottom, rgba(255,255,255,0.2) 0px, rgba(255,255,255,0.2) 15px, transparent 15px, transparent 30px)',
            boxShadow: '0 0 10px rgba(255,255,255,0.1)',
          }} />

          {/* 2P control zone indicators */}
          {mode === '2p' && (
            <>
              <div style={{
                position: 'absolute',
                bottom: 15,
                left: 15,
                color: '#22c55e',
                fontSize: 10,
                opacity: 0.6,
                background: 'rgba(34,197,94,0.1)',
                padding: '4px 8px',
                borderRadius: 6,
              }}>
                P1 ZONE
              </div>
              <div style={{
                position: 'absolute',
                bottom: 15,
                right: 15,
                color: '#ef4444',
                fontSize: 10,
                opacity: 0.6,
                background: 'rgba(239,68,68,0.1)',
                padding: '4px 8px',
                borderRadius: 6,
              }}>
                P2 ZONE
              </div>
            </>
          )}

          {/* Paddles */}
          {renderPaddle(p1, true)}
          {renderPaddle(p2, false)}

          {/* Ball */}
          {!winner && renderBall()}
        </>
      )}

      {/* Winner overlay */}
      {winner && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 36,
              color: winner.includes('1') || winner === 'YOU' ? '#22c55e' : '#ef4444',
              marginBottom: 12,
              textShadow: `0 0 20px ${winner.includes('1') || winner === 'YOU' ? 'rgba(34,197,94,0.5)' : 'rgba(239,68,68,0.5)'}`,
            }}>
              {winner} WIN{winner === 'YOU' ? '' : 'S'}!
            </div>
            <div style={{
              fontSize: 28,
              marginBottom: 24,
              display: 'flex',
              gap: 16,
              alignItems: 'center',
            }}>
              <span style={{ color: '#22c55e' }}>{scores.a}</span>
              <span style={{ color: '#666' }}>-</span>
              <span style={{ color: '#ef4444' }}>{scores.b}</span>
            </div>
            <div style={{
              fontSize: 14,
              color: '#60a5fa',
              padding: '12px 24px',
              border: '2px solid #60a5fa',
              borderRadius: 8,
            }}>
              TAP TO PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pong;
