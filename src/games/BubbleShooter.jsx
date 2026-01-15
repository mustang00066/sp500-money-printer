import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const BubbleShooter = ({ isActive }) => {
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7'];
  const [bubbles, setBubbles] = useState([]);
  const [shooter, setShooter] = useState({ angle: -90, color: colors[0] });
  const [flying, setFlying] = useState(null);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [pops, setPops] = useState(0);
  const containerRef = useRef(null);
  const frameRef = useRef();

  const generateBubbles = useCallback(() => {
    const b = [];
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 8; col++) {
        if (Math.random() > 0.3) {
          b.push({
            id: `${row}-${col}`,
            x: col * 40 + 20 + (row % 2) * 20,
            y: row * 35 + 50,
            color: colors[Math.floor(Math.random() * 5)]
          });
        }
      }
    }
    return b;
  }, []);

  const resetGame = useCallback(() => {
    setBubbles(generateBubbles());
    setShooter({ angle: -90, color: colors[Math.floor(Math.random() * 5)] });
    setFlying(null);
    setScore(0);
    setPops(0);
    setGameOver(false);
    setStarted(true);
    sounds.start();
  }, [generateBubbles]);

  const shoot = (e) => {
    if (!started || gameOver) {
      resetGame();
      return;
    }
    if (flying) return;

    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const clientX = e.touches?.[0]?.clientX || e.clientX;
    const clientY = e.touches?.[0]?.clientY || e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const angle = Math.atan2(y - 430, x - 175) * 180 / Math.PI;
    const clampedAngle = Math.max(-160, Math.min(-20, angle));

    setShooter(s => ({ ...s, angle: clampedAngle }));
    setFlying({
      x: 175,
      y: 430,
      vx: Math.cos(clampedAngle * Math.PI / 180) * 10,
      vy: Math.sin(clampedAngle * Math.PI / 180) * 10,
      color: shooter.color
    });
    sounds.tap();
  };

  useEffect(() => {
    if (!isActive || !flying || !started) return;

    const loop = () => {
      setFlying(f => {
        if (!f) return null;

        let { x, y, vx, vy, color } = f;
        x += vx;
        y += vy;

        // Bounce off walls
        if (x < 15 || x > 335) vx = -vx;

        // Hit top
        if (y < 40) {
          setBubbles(b => [...b, { id: Date.now(), x, y: 50, color }]);
          setShooter(s => ({ ...s, color: colors[Math.floor(Math.random() * 5)] }));
          return null;
        }

        // Check bubble collisions
        for (const bubble of bubbles) {
          const dist = Math.sqrt((bubble.x - x) ** 2 + (bubble.y - y) ** 2);
          if (dist < 32) {
            const newBubble = { id: Date.now(), x, y, color };
            setBubbles(b => {
              const newBubbles = [...b, newBubble];

              // Find matching bubbles
              const matched = new Set();
              const toCheck = [newBubble];

              while (toCheck.length > 0) {
                const current = toCheck.pop();
                if (matched.has(current.id)) continue;
                matched.add(current.id);

                for (const other of newBubbles) {
                  if (other.color === color && !matched.has(other.id)) {
                    const d = Math.sqrt((other.x - current.x) ** 2 + (other.y - current.y) ** 2);
                    if (d < 45) toCheck.push(other);
                  }
                }
              }

              if (matched.size >= 3) {
                setScore(s => s + matched.size * 10);
                setPops(p => p + matched.size);
                sounds.collect();
                const remaining = newBubbles.filter(bu => !matched.has(bu.id));

                // Check win
                if (remaining.length === 0) {
                  setBest(b => Math.max(b, score + matched.size * 10 + 100));
                  setScore(s => s + 100);
                  sounds.levelUp();
                  setGameOver(true);
                }

                return remaining;
              }

              // Check lose - bubbles too low
              const lowestY = Math.max(...newBubbles.map(bu => bu.y));
              if (lowestY > 380) {
                setBest(b => Math.max(b, score));
                sounds.gameOver();
                setGameOver(true);
              }

              return newBubbles;
            });
            setShooter(s => ({ ...s, color: colors[Math.floor(Math.random() * 5)] }));
            return null;
          }
        }

        return { x, y, vx, vy, color };
      });

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, flying, bubbles, started, score]);

  const won = started && bubbles.length === 0 && !flying;

  // Get bubble gradient based on color
  const getBubbleStyle = (color) => {
    const colorMap = {
      '#ef4444': { light: '#fca5a5', dark: '#b91c1c' },
      '#3b82f6': { light: '#93c5fd', dark: '#1d4ed8' },
      '#22c55e': { light: '#86efac', dark: '#15803d' },
      '#facc15': { light: '#fef08a', dark: '#ca8a04' },
      '#a855f7': { light: '#d8b4fe', dark: '#7e22ce' },
    };
    const c = colorMap[color] || { light: color, dark: color };
    return `radial-gradient(circle at 30% 30%, ${c.light} 0%, ${color} 50%, ${c.dark} 100%)`;
  };

  return (
    <div
      ref={containerRef}
      onClick={shoot}
      onTouchStart={shoot}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0c1929 0%, #1e3a5f 50%, #1e3a8a 100%)',
        cursor: 'crosshair'
      }}
    >
      {/* Background bubbles decoration */}
      {[...Array(10)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 35) % 100}%`,
          top: `${(i * 45) % 100}%`,
          width: 20 + (i % 3) * 10,
          height: 20 + (i % 3) * 10,
          background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.1), transparent)',
          borderRadius: '50%',
        }} />
      ))}

      {/* Stats */}
      <div style={{
        position: 'absolute',
        top: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        color: 'white',
        fontWeight: 'bold',
        fontSize: 24,
        background: 'linear-gradient(180deg, rgba(0,0,0,0.5), rgba(0,0,0,0.7))',
        padding: '8px 24px',
        borderRadius: 16,
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      }}>
        {score}
      </div>

      <div style={{
        position: 'absolute',
        top: 12,
        right: 12,
        color: '#fef08a',
        fontSize: 12,
        fontWeight: 'bold',
        background: 'linear-gradient(180deg, rgba(202,138,4,0.3), rgba(161,98,7,0.5))',
        padding: '6px 12px',
        borderRadius: 8,
        border: '1px solid rgba(250,204,21,0.3)',
      }}>
        POPS: {pops}
      </div>

      {/* Bubbles */}
      {bubbles.map(b => (
        <div
          key={b.id}
          style={{
            position: 'absolute',
            left: b.x - 17,
            top: b.y - 17,
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: getBubbleStyle(b.color),
            boxShadow: `inset -4px -4px 8px rgba(0,0,0,0.3), inset 4px 4px 8px rgba(255,255,255,0.3), 0 2px 8px rgba(0,0,0,0.3)`,
          }}
        >
          {/* Shine */}
          <div style={{
            position: 'absolute',
            top: 5,
            left: 6,
            width: 8,
            height: 6,
            background: 'rgba(255,255,255,0.5)',
            borderRadius: '50%',
            transform: 'rotate(-30deg)',
          }} />
        </div>
      ))}

      {/* Flying bubble */}
      {flying && (
        <div style={{
          position: 'absolute',
          left: flying.x - 17,
          top: flying.y - 17,
          width: 34,
          height: 34,
          borderRadius: '50%',
          background: getBubbleStyle(flying.color),
          boxShadow: `0 0 20px ${flying.color}, inset -3px -3px 6px rgba(0,0,0,0.2)`,
        }}>
          <div style={{
            position: 'absolute',
            top: 5,
            left: 6,
            width: 8,
            height: 6,
            background: 'rgba(255,255,255,0.5)',
            borderRadius: '50%',
            transform: 'rotate(-30deg)',
          }} />
        </div>
      )}

      {/* Shooter */}
      <div style={{
        position: 'absolute',
        bottom: 30,
        left: 175,
        width: 6,
        height: 55,
        background: 'linear-gradient(90deg, #4b5563, #6b7280, #4b5563)',
        transformOrigin: 'bottom center',
        transform: `translateX(-50%) rotate(${shooter.angle + 90}deg)`,
        borderRadius: 3,
        boxShadow: '0 0 8px rgba(0,0,0,0.5)',
      }} />
      <div style={{
        position: 'absolute',
        bottom: 18,
        left: 175 - 24,
        width: 48,
        height: 48,
        borderRadius: '50%',
        background: getBubbleStyle(shooter.color),
        border: '4px solid #374151',
        boxShadow: `0 0 20px ${shooter.color}, inset -4px -4px 8px rgba(0,0,0,0.2)`,
      }}>
        <div style={{
          position: 'absolute',
          top: 8,
          left: 10,
          width: 10,
          height: 8,
          background: 'rgba(255,255,255,0.5)',
          borderRadius: '50%',
          transform: 'rotate(-30deg)',
        }} />
      </div>

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#60a5fa',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(96,165,250,0.5)',
              fontWeight: 'bold',
            }}>
              BUBBLE SHOOTER
            </div>
            <div style={{
              display: 'flex',
              gap: 12,
              marginBottom: 24
            }}>
              {colors.slice(0, 4).map((c, i) => (
                <div key={i} style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: getBubbleStyle(c),
                  boxShadow: `0 0 10px ${c}, inset -2px -2px 4px rgba(0,0,0,0.2)`,
                }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              MATCH 3+ TO POP!
            </div>
            <div style={{
              fontSize: 14,
              color: '#22c55e',
              padding: '14px 28px',
              border: '2px solid #22c55e',
              borderRadius: 8,
              boxShadow: '0 0 20px rgba(34,197,94,0.3)',
            }}>
              TAP TO START
            </div>
            {best > 0 && (
              <div style={{ fontSize: 14, color: '#facc15', marginTop: 16 }}>
                BEST: {best}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Win overlay */}
      {won && gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#22c55e',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
            }}>
              CLEARED!
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 12, color: '#fff' }}>
              {score}
            </div>
            <div style={{
              fontSize: 18,
              color: '#facc15',
              marginBottom: 12,
              textShadow: '0 0 10px rgba(250,204,21,0.5)',
            }}>
              +100 BONUS!
            </div>
            {score >= best && (
              <div style={{
                color: '#facc15',
                fontSize: 18,
                marginBottom: 12,
                textShadow: '0 0 15px rgba(250,204,21,0.5)',
              }}>
                NEW BEST!
              </div>
            )}
            <div style={{
              fontSize: 14,
              marginTop: 16,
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

      {/* Lose overlay */}
      {gameOver && !won && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {score}
            </div>
            <div style={{ fontSize: 16, color: '#888', marginBottom: 12 }}>
              POPS: {pops}
            </div>
            {score >= best && score > 0 && (
              <div style={{
                color: '#facc15',
                fontSize: 18,
                marginBottom: 12,
                textShadow: '0 0 15px rgba(250,204,21,0.5)',
              }}>
                NEW BEST!
              </div>
            )}
            <div style={{
              fontSize: 14,
              marginTop: 16,
              color: '#60a5fa',
              padding: '12px 24px',
              border: '2px solid #60a5fa',
              borderRadius: 8,
            }}>
              TAP TO RETRY
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BubbleShooter;
