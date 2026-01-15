import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const DodgeFalling = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 175 });
  const [objs, setObjs] = useState([]);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const containerRef = useRef(null);

  const resetGame = useCallback(() => {
    setPlayer({ x: 175 });
    setObjs([]);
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
      const relativeX = clientX - rect.left;
      setPlayer({ x: Math.max(20, Math.min(330, relativeX)) });
    };

    const container = containerRef.current;
    container?.addEventListener('touchmove', handleMove, { passive: true });
    container?.addEventListener('mousemove', handleMove);

    const loop = setInterval(() => {
      // Spawn bombs
      if (Math.random() < 0.04 + score * 0.0001) {
        setObjs(o => [...o, {
          id: Date.now() + Math.random(),
          x: Math.random() * 300 + 25,
          y: 0,
          speed: 3 + Math.random() * 2
        }]);
      }

      // Move bombs and check collision
      setObjs(o => {
        const updated = [];
        for (const obj of o) {
          const newY = obj.y + obj.speed;
          if (newY > 500) continue; // Remove if off screen

          // Check collision with player
          if (Math.abs(obj.x - player.x) < 28 && newY > 400 && newY < 470) {
            setDead(true);
            setBest(b => Math.max(b, score));
            sounds.gameOver();
            return o;
          }

          updated.push({ ...obj, y: newY });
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
  }, [isActive, dead, started, player.x, score]);

  const handleClick = () => {
    if (!started || dead) {
      resetGame();
    }
  };

  // 3D bomb render function
  const renderBomb = (o) => (
    <div key={o.id} style={{
      position: 'absolute',
      left: o.x - 18,
      top: o.y - 22,
      width: 36,
      height: 44,
    }}>
      {/* Fuse */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 4,
        height: 10,
        background: 'linear-gradient(180deg, #f97316, #78350f)',
        borderRadius: 2,
      }}>
        {/* Spark */}
        <div style={{
          position: 'absolute',
          top: -6,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 8,
          height: 8,
          background: 'radial-gradient(circle, #fef08a 0%, #f97316 50%, transparent 70%)',
          borderRadius: '50%',
        }} />
      </div>
      {/* Body */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        width: 36,
        height: 36,
        background: 'radial-gradient(circle at 35% 35%, #4b5563 0%, #1f2937 50%, #111827 100%)',
        borderRadius: '50%',
        boxShadow: '0 4px 12px rgba(0,0,0,0.5), inset 2px 2px 6px rgba(255,255,255,0.1)',
      }}>
        {/* Highlight */}
        <div style={{
          position: 'absolute',
          top: 6,
          left: 6,
          width: 8,
          height: 6,
          background: 'rgba(255,255,255,0.3)',
          borderRadius: '50%',
        }} />
      </div>
    </div>
  );

  // 3D player render function
  const renderPlayer = () => (
    <div style={{
      position: 'absolute',
      bottom: 28,
      left: player.x - 18,
      width: 36,
      height: 40,
    }}>
      {/* Body */}
      <div style={{
        width: 36,
        height: 32,
        background: 'radial-gradient(circle at 40% 40%, #86efac 0%, #22c55e 50%, #15803d 100%)',
        borderRadius: '50%',
        boxShadow: '0 4px 12px rgba(34,197,94,0.5), inset -3px -3px 6px rgba(0,0,0,0.2), inset 3px 3px 6px rgba(255,255,255,0.3)',
      }}>
        {/* Eyes */}
        <div style={{
          position: 'absolute',
          top: 8,
          left: 6,
          width: 8,
          height: 8,
          background: 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)',
          borderRadius: '50%',
        }}>
          <div style={{
            position: 'absolute',
            right: 1,
            top: 2,
            width: 4,
            height: 4,
            background: '#166534',
            borderRadius: '50%',
          }} />
        </div>
        <div style={{
          position: 'absolute',
          top: 8,
          right: 6,
          width: 8,
          height: 8,
          background: 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)',
          borderRadius: '50%',
        }}>
          <div style={{
            position: 'absolute',
            right: 1,
            top: 2,
            width: 4,
            height: 4,
            background: '#166534',
            borderRadius: '50%',
          }} />
        </div>
      </div>
      {/* Legs */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 6,
        width: 8,
        height: 10,
        background: 'linear-gradient(180deg, #22c55e, #15803d)',
        borderRadius: '0 0 4px 4px',
      }} />
      <div style={{
        position: 'absolute',
        bottom: 0,
        right: 6,
        width: 8,
        height: 10,
        background: 'linear-gradient(180deg, #22c55e, #15803d)',
        borderRadius: '0 0 4px 4px',
      }} />
    </div>
  );

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="game-container"
      style={{ background: 'linear-gradient(180deg, #312e81 0%, #581c87 50%, #7c3aed 100%)' }}
    >
      {/* Background decoration */}
      {[...Array(8)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 40) % 100}%`,
          top: `${(i * 35) % 100}%`,
          width: 60,
          height: 60,
          background: 'radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      ))}

      {/* Score */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        color: 'white',
        fontWeight: 'bold',
        fontSize: 28,
        background: 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
        padding: '8px 24px',
        borderRadius: 12,
        textShadow: '0 0 10px rgba(168,85,247,0.5)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      }}>
        {score}
      </div>

      {/* Bombs */}
      {objs.map(renderBomb)}

      {/* Player */}
      {renderPlayer()}

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#a855f7',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(168,85,247,0.5)',
              fontWeight: 'bold',
            }}>
              DODGE FALLING
            </div>
            <div style={{ display: 'flex', gap: 20, marginBottom: 24 }}>
              <div style={{
                width: 40,
                height: 40,
                background: 'radial-gradient(circle at 35% 35%, #4b5563, #1f2937, #111827)',
                borderRadius: '50%',
                boxShadow: '0 0 10px rgba(0,0,0,0.5)',
              }} />
              <div style={{
                width: 40,
                height: 40,
                background: 'radial-gradient(circle at 40% 40%, #86efac, #22c55e, #15803d)',
                borderRadius: '50%',
                boxShadow: '0 0 15px rgba(34,197,94,0.5)',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              MOVE TO DODGE BOMBS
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
              fontWeight: 'bold',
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

export default DodgeFalling;
