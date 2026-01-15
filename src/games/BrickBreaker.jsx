import React, { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const BrickBreaker = ({ isActive }) => {
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ w: 350, h: 500 });
  const [paddle, setPaddle] = useState(135);
  const [ball, setBall] = useState({ x: 175, y: 380, dx: 3, dy: -3 });
  const brickColors = [
    { main: '#ef4444', light: '#fca5a5', dark: '#b91c1c' }, // Red
    { main: '#f97316', light: '#fdba74', dark: '#c2410c' }, // Orange
    { main: '#facc15', light: '#fef08a', dark: '#ca8a04' }, // Yellow
    { main: '#22c55e', light: '#86efac', dark: '#15803d' }, // Green
    { main: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' }, // Blue
  ];
  const [bricks, setBricks] = useState(() => {
    const b = [];
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 7; c++)
        b.push({ id: r * 7 + c, x: c * 50 + 5, y: r * 26 + 60, color: brickColors[r] });
    return b;
  });
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [started, setStarted] = useState(false);
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    const updateDims = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDims({ w: Math.min(rect.width, 350), h: Math.min(rect.height, 500) });
      }
    };
    updateDims();
    window.addEventListener('resize', updateDims);
    return () => window.removeEventListener('resize', updateDims);
  }, []);

  const resetGame = useCallback(() => {
    setBricks(() => {
      const b = [];
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 7; c++)
          b.push({ id: r * 7 + c, x: c * 50 + 5, y: r * 26 + 60, color: brickColors[r] });
      return b;
    });
    setBall({ x: 175, y: 380, dx: 3, dy: -3 });
    setPaddle(135);
    setScore(0);
    setLives(3);
    setParticles([]);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || lives <= 0 || !started) return;

    const move = (e) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clientX = e.touches?.[0]?.clientX || e.clientX;
      const x = clientX - rect.left;
      setPaddle(Math.max(0, Math.min(dims.w - 80, x - 40)));
    };

    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move);

    const loop = setInterval(() => {
      // Clean up particles
      setParticles(p => p.filter(x => Date.now() - x.time < 500));

      setBall(b => {
        let { x, y, dx, dy } = b;
        x += dx;
        y += dy;

        if (x <= 8 || x >= dims.w - 8) {
          dx = -dx;
          sounds.hit();
        }
        if (y <= 8) {
          dy = Math.abs(dy);
          sounds.hit();
        }
        if (y >= dims.h - 50) {
          setLives(l => {
            if (l <= 1) sounds.gameOver();
            else sounds.hit();
            return l - 1;
          });
          return { x: 175, y: 380, dx: 3 * (Math.random() > 0.5 ? 1 : -1), dy: -3 };
        }

        const paddleY = dims.h - 65;
        if (y >= paddleY && y <= paddleY + 16 && x >= paddle && x <= paddle + 80) {
          dy = -Math.abs(dy);
          dx = (x - paddle - 40) / 8;
          sounds.hit();
        }

        setBricks(curr => {
          let hit = false;
          let hitBrick = null;
          const remaining = curr.filter(brick => {
            if (x >= brick.x && x <= brick.x + 46 && y >= brick.y && y <= brick.y + 22) {
              hit = true;
              hitBrick = brick;
              setScore(s => s + 10);
              // Add particles
              setParticles(p => [...p, ...Array(6).fill(0).map(() => ({
                id: Date.now() + Math.random(),
                x: brick.x + 23,
                y: brick.y + 11,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                color: brick.color.main,
                time: Date.now(),
              }))]);
              return false;
            }
            return true;
          });
          if (hit) {
            dy = -dy;
            sounds.clear();
          }
          if (remaining.length === 0) {
            sounds.victory();
          }
          return remaining;
        });

        return { x, y, dx, dy };
      });
    }, 16);

    return () => {
      clearInterval(loop);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('touchmove', move);
    };
  }, [isActive, lives, started, paddle, dims]);

  const handleTap = () => {
    if (!started || lives <= 0 || bricks.length === 0) {
      resetGame();
    }
  };

  // Render a 3D brick
  const renderBrick = (brick) => (
    <div key={brick.id} style={{
      position: 'absolute',
      left: brick.x,
      top: brick.y,
      width: 46,
      height: 22,
    }}>
      {/* Main brick body */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(180deg, ${brick.color.light} 0%, ${brick.color.main} 30%, ${brick.color.dark} 100%)`,
        borderRadius: 4,
        boxShadow: `
          inset 0 2px 4px rgba(255,255,255,0.4),
          inset 0 -2px 4px rgba(0,0,0,0.2),
          0 3px 6px rgba(0,0,0,0.3)
        `,
      }}>
        {/* Shine effect */}
        <div style={{
          position: 'absolute',
          top: 2,
          left: 4,
          right: 4,
          height: 6,
          background: 'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)',
          borderRadius: '4px 4px 0 0',
        }} />
      </div>
    </div>
  );

  // Render particles
  const renderParticle = (p) => {
    const age = (Date.now() - p.time) / 500;
    const x = p.x + p.vx * age * 20;
    const y = p.y + p.vy * age * 20 + age * age * 50;
    return (
      <div key={p.id} style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 6 * (1 - age),
        height: 6 * (1 - age),
        background: p.color,
        borderRadius: '50%',
        opacity: 1 - age,
        boxShadow: `0 0 4px ${p.color}`,
      }} />
    );
  };

  return (
    <div ref={containerRef} onClick={handleTap} className="game-container" style={{
      background: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      overflow: 'hidden',
    }}>
      {/* Decorative stars */}
      {[...Array(30)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 37) % 100}%`,
          top: `${(i * 61) % 100}%`,
          width: 2,
          height: 2,
          background: 'white',
          borderRadius: '50%',
          opacity: 0.3,
        }} />
      ))}

      {/* HUD */}
      <div style={{
        position: 'absolute',
        top: 12,
        left: 12,
        background: 'rgba(0,0,0,0.6)',
        padding: '6px 14px',
        borderRadius: 20,
        border: '1px solid rgba(251,191,36,0.5)',
      }}>
        <span style={{ color: '#fbbf24', fontSize: 14, fontWeight: 'bold' }}>
          SCORE: {score}
        </span>
      </div>

      {/* Lives */}
      <div style={{
        position: 'absolute',
        top: 12,
        right: 12,
        display: 'flex',
        gap: 6,
        background: 'rgba(0,0,0,0.6)',
        padding: '6px 12px',
        borderRadius: 20,
      }}>
        {[...Array(3)].map((_, i) => (
          <div key={i} style={{
            width: 16,
            height: 16,
            background: i < lives
              ? 'radial-gradient(circle at 30% 30%, #fca5a5, #ef4444, #b91c1c)'
              : '#333',
            borderRadius: '50%',
            boxShadow: i < lives ? '0 0 8px #ef4444' : 'none',
          }} />
        ))}
      </div>

      {/* Bricks */}
      {bricks.map(renderBrick)}

      {/* Particles */}
      {particles.map(renderParticle)}

      {/* Ball */}
      {started && (
        <div style={{
          position: 'absolute',
          left: ball.x - 10,
          top: ball.y - 10,
          width: 20,
          height: 20,
        }}>
          {/* Ball body */}
          <div style={{
            width: '100%',
            height: '100%',
            background: 'radial-gradient(circle at 30% 30%, #ffffff 0%, #e0e0e0 50%, #a0a0a0 100%)',
            borderRadius: '50%',
            boxShadow: '0 0 15px rgba(255,255,255,0.8), inset -3px -3px 6px rgba(0,0,0,0.2)',
          }}>
            {/* Shine */}
            <div style={{
              position: 'absolute',
              top: 3,
              left: 4,
              width: 6,
              height: 6,
              background: 'rgba(255,255,255,0.8)',
              borderRadius: '50%',
            }} />
          </div>
        </div>
      )}

      {/* Paddle */}
      <div style={{
        position: 'absolute',
        left: paddle,
        top: dims.h - 65,
        width: 80,
        height: 16,
      }}>
        {/* Paddle body */}
        <div style={{
          width: '100%',
          height: '100%',
          background: 'linear-gradient(180deg, #60a5fa 0%, #3b82f6 30%, #1d4ed8 100%)',
          borderRadius: 8,
          boxShadow: `
            0 0 20px rgba(59,130,246,0.5),
            inset 0 2px 4px rgba(255,255,255,0.4),
            inset 0 -2px 4px rgba(0,0,0,0.2)
          `,
        }}>
          {/* Shine */}
          <div style={{
            position: 'absolute',
            top: 2,
            left: 10,
            right: 10,
            height: 5,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)',
            borderRadius: 4,
          }} />
          {/* Edge highlights */}
          <div style={{
            position: 'absolute',
            left: 4,
            top: 4,
            bottom: 4,
            width: 8,
            background: 'linear-gradient(90deg, rgba(255,255,255,0.3), transparent)',
            borderRadius: '4px 0 0 4px',
          }} />
          <div style={{
            position: 'absolute',
            right: 4,
            top: 4,
            bottom: 4,
            width: 8,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3))',
            borderRadius: '0 4px 4px 0',
          }} />
        </div>
      </div>

      {/* Border glow */}
      <div style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        border: '4px solid',
        borderImage: 'linear-gradient(180deg, #60a5fa, #8b5cf6) 1',
        pointerEvents: 'none',
        boxShadow: 'inset 0 0 30px rgba(139,92,246,0.2)',
      }} />

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 24,
              color: '#60a5fa',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(96,165,250,0.5)',
            }}>
              BRICK BREAKER
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 24 }}>
              {brickColors.map((c, i) => (
                <div key={i} style={{
                  width: 35,
                  height: 18,
                  background: `linear-gradient(180deg, ${c.light}, ${c.main}, ${c.dark})`,
                  borderRadius: 4,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                }} />
              ))}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              BREAK ALL THE BRICKS!
            </div>
            <div style={{
              fontSize: 14,
              color: '#60a5fa',
              padding: '12px 24px',
              border: '2px solid #60a5fa',
              borderRadius: 8,
            }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {lives <= 0 && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 16 }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            <div style={{
              fontSize: 12,
              marginTop: 20,
              color: '#60a5fa',
              padding: '10px 20px',
              border: '2px solid #60a5fa',
              borderRadius: 8,
            }}>
              TAP TO RETRY
            </div>
          </div>
        </div>
      )}

      {bricks.length === 0 && started && lives > 0 && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#22c55e',
              marginBottom: 16,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
            }}>
              YOU WIN!
            </div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            <div style={{
              fontSize: 12,
              marginTop: 20,
              color: '#60a5fa',
              padding: '10px 20px',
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

export default BrickBreaker;
