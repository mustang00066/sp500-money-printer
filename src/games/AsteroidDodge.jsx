import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const AsteroidDodge = ({ isActive }) => {
  const [ship, setShip] = useState({ x: 175, y: 380 });
  const [asts, setAsts] = useState([]);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [stars] = useState(() =>
    [...Array(50)].map(() => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 1
    }))
  );
  const containerRef = useRef(null);

  const resetGame = useCallback(() => {
    setShip({ x: 175, y: 380 });
    setAsts([]);
    setScore(0);
    setDead(false);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || dead || !started) return;

    const handleMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.touches?.[0]?.clientX || e.clientX;
      const clientY = e.touches?.[0]?.clientY || e.clientY;
      const relativeX = clientX - rect.left;
      const relativeY = clientY - rect.top;
      setShip({
        x: Math.max(20, Math.min(330, relativeX)),
        y: Math.max(20, Math.min(460, relativeY))
      });
    };

    const container = containerRef.current;
    container?.addEventListener('touchmove', handleMove, { passive: true });
    container?.addEventListener('mousemove', handleMove);

    const loop = setInterval(() => {
      // Spawn asteroids
      if (Math.random() < 0.04 + score * 0.00005) {
        setAsts(a => [...a, {
          id: Date.now() + Math.random(),
          x: Math.random() * 300 + 25,
          y: -30,
          size: Math.random() * 25 + 20,
          speed: 2.5 + Math.random() * 2 + score * 0.001,
          rotation: Math.random() * 360
        }]);
      }

      // Move asteroids and check collision
      setAsts(a => {
        const updated = [];
        for (const ast of a) {
          const newY = ast.y + ast.speed;
          if (newY > 540) continue;

          // Collision check
          const dist = Math.sqrt((ast.x - ship.x) ** 2 + (ast.y - ship.y) ** 2);
          if (dist < ast.size / 2 + 14) {
            setDead(true);
            setBest(b => Math.max(b, score));
            sounds.gameOver();
            return a;
          }

          updated.push({ ...ast, y: newY, rotation: ast.rotation + 2 });
        }
        return updated;
      });

      setScore(s => s + 1);
    }, 30);

    return () => {
      clearInterval(loop);
      container?.removeEventListener('touchmove', handleMove);
      container?.removeEventListener('mousemove', handleMove);
    };
  }, [isActive, dead, started, ship.x, ship.y, score]);

  const handleClick = () => {
    if (!started || dead) {
      resetGame();
    }
  };

  // Render 3D ship
  const renderShip = () => (
    <div style={{
      position: 'absolute',
      left: ship.x - 18,
      top: ship.y - 18,
      width: 36,
      height: 36,
      zIndex: 5
    }}>
      {/* Ship body */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 8,
        width: 20,
        height: 28,
        background: 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 40%, #1d4ed8 100%)',
        borderRadius: '50% 50% 30% 30%',
        boxShadow: '0 0 15px rgba(59,130,246,0.5), inset 2px 0 4px rgba(255,255,255,0.3), inset -2px 0 4px rgba(0,0,0,0.2)',
      }} />
      {/* Cockpit */}
      <div style={{
        position: 'absolute',
        top: 6,
        left: 12,
        width: 12,
        height: 10,
        background: 'radial-gradient(circle at 30% 30%, #67e8f9, #06b6d4, #0891b2)',
        borderRadius: '50% 50% 30% 30%',
        boxShadow: '0 0 8px rgba(6,182,212,0.6)',
      }} />
      {/* Wings */}
      <div style={{
        position: 'absolute',
        top: 18,
        left: 0,
        width: 36,
        height: 10,
        background: 'linear-gradient(90deg, #1d4ed8 0%, #3b82f6 30%, #3b82f6 70%, #1d4ed8 100%)',
        borderRadius: 3,
      }} />
      {/* Engine flame */}
      {started && !dead && (
        <>
          <div style={{
            position: 'absolute',
            bottom: -10,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 10,
            height: 16,
            background: 'linear-gradient(180deg, #fbbf24 0%, #f97316 50%, #ef4444 100%)',
            borderRadius: '30% 30% 50% 50%',
            boxShadow: '0 0 15px rgba(251,191,36,0.8)',
            opacity: 0.7 + Math.random() * 0.3,
          }} />
          <div style={{
            position: 'absolute',
            bottom: -6,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 6,
            height: 10,
            background: 'linear-gradient(180deg, #fff 0%, #fef08a 100%)',
            borderRadius: '30% 30% 50% 50%',
          }} />
        </>
      )}
    </div>
  );

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #030712 0%, #0f172a 50%, #1e1b4b 100%)',
        overflow: 'hidden'
      }}
    >
      {/* Stars background */}
      {stars.map((star, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: star.size,
            height: star.size,
            background: `radial-gradient(circle, rgba(255,255,255,${0.8 + Math.random() * 0.2}) 0%, transparent 70%)`,
            borderRadius: '50%',
            left: `${star.x}%`,
            top: `${star.y}%`,
            boxShadow: star.size > 2 ? '0 0 4px rgba(255,255,255,0.5)' : 'none',
          }}
        />
      ))}

      {/* Nebula glow */}
      <div style={{
        position: 'absolute',
        top: '30%',
        right: '10%',
        width: 150,
        height: 150,
        background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)',
        borderRadius: '50%',
      }} />

      {/* Score */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        color: 'white',
        fontWeight: 'bold',
        fontSize: 28,
        background: 'linear-gradient(180deg, rgba(0,0,0,0.5), rgba(0,0,0,0.7))',
        padding: '8px 24px',
        borderRadius: 16,
        zIndex: 10,
        boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
        textShadow: '0 0 10px rgba(96,165,250,0.5)',
      }}>
        {score}
      </div>

      {/* Asteroids */}
      {asts.map(a => (
        <div
          key={a.id}
          style={{
            position: 'absolute',
            left: a.x - a.size / 2,
            top: a.y - a.size / 2,
            width: a.size,
            height: a.size,
            background: 'radial-gradient(circle at 35% 35%, #9ca3af 0%, #6b7280 40%, #4b5563 70%, #374151 100%)',
            borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
            transform: `rotate(${a.rotation}deg)`,
            boxShadow: 'inset -4px -4px 8px rgba(0,0,0,0.4), inset 4px 4px 8px rgba(255,255,255,0.1), 0 4px 12px rgba(0,0,0,0.5)',
          }}
        >
          {/* Crater */}
          <div style={{
            position: 'absolute',
            top: '30%',
            left: '25%',
            width: '30%',
            height: '25%',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '50%',
          }} />
          <div style={{
            position: 'absolute',
            bottom: '25%',
            right: '20%',
            width: '20%',
            height: '15%',
            background: 'rgba(0,0,0,0.2)',
            borderRadius: '50%',
          }} />
        </div>
      ))}

      {/* Ship */}
      {renderShip()}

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
              ASTEROID DODGE
            </div>
            <div style={{ display: 'flex', gap: 20, marginBottom: 24, alignItems: 'center' }}>
              <div style={{
                width: 40,
                height: 40,
                background: 'radial-gradient(circle at 35% 35%, #9ca3af, #6b7280, #4b5563)',
                borderRadius: '30% 70% 70% 30%',
                boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              }} />
              <div style={{
                width: 30,
                height: 36,
                background: 'linear-gradient(180deg, #93c5fd, #3b82f6, #1d4ed8)',
                borderRadius: '50% 50% 30% 30%',
                boxShadow: '0 0 15px rgba(59,130,246,0.5)',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              MOVE TO DODGE ASTEROIDS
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

      {/* Game over overlay */}
      {dead && (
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
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 12, color: '#fff' }}>
              {score}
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

export default AsteroidDodge;
