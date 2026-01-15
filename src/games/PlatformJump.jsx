import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const PlatformJump = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 175, y: 380, vy: 0 });
  const [plats, setPlats] = useState([]);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const containerRef = useRef(null);

  const generatePlats = useCallback(() => {
    const p = [{ x: 175, y: 420, w: 80, type: 'normal' }];
    for (let i = 1; i < 10; i++) {
      p.push({
        x: Math.random() * 260 + 45,
        y: 420 - i * 55,
        w: 50 + Math.random() * 35,
        type: Math.random() < 0.15 ? 'spring' : Math.random() < 0.1 ? 'breakable' : 'normal'
      });
    }
    return p;
  }, []);

  const resetGame = useCallback(() => {
    setPlayer({ x: 175, y: 380, vy: 0 });
    setPlats(generatePlats());
    setScore(0);
    setDead(false);
    setStarted(true);
    sounds.start();
  }, [generatePlats]);

  useEffect(() => {
    if (!isActive || dead || !started) return;

    const handleMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.touches?.[0]?.clientX || e.clientX;
      const relativeX = clientX - rect.left;
      setPlayer(p => ({ ...p, x: Math.max(20, Math.min(330, relativeX)) }));
    };

    const container = containerRef.current;
    container?.addEventListener('touchmove', handleMove, { passive: true });
    container?.addEventListener('mousemove', handleMove);

    const loop = setInterval(() => {
      setPlayer(p => {
        let vy = p.vy + 0.4;
        let y = p.y + vy;

        if (vy > 0) {
          for (const pl of plats) {
            if (
              y >= pl.y - 14 &&
              y <= pl.y + 6 &&
              p.x >= pl.x - pl.w / 2 - 14 &&
              p.x <= pl.x + pl.w / 2 + 14
            ) {
              if (pl.type === 'breakable') {
                pl.breaking = true;
                vy = -8;
              } else {
                vy = pl.type === 'spring' ? -14 : -11;
              }
              y = pl.y - 14;
              if (pl.type === 'spring') {
                sounds.powerUp();
              } else {
                sounds.jump();
              }
              break;
            }
          }
        }

        if (y < 180) {
          const diff = 180 - y;
          y = 180;

          setPlats(ps => {
            let u = ps
              .filter(pl => !pl.breaking)
              .map(pl => ({ ...pl, y: pl.y + diff }))
              .filter(pl => pl.y < 520);

            while (u.length < 10) {
              const top = Math.min(...u.map(x => x.y));
              u.push({
                x: Math.random() * 260 + 45,
                y: top - 50 - Math.random() * 25,
                w: 45 + Math.random() * 35,
                type: Math.random() < 0.15 ? 'spring' : Math.random() < 0.1 ? 'breakable' : 'normal'
              });
            }

            return u;
          });

          setScore(s => s + Math.round(diff));
        }

        if (y > 520) {
          setDead(true);
          setBest(b => Math.max(b, score));
          sounds.gameOver();
        }

        return { ...p, y, vy };
      });
    }, 16);

    return () => {
      clearInterval(loop);
      container?.removeEventListener('touchmove', handleMove);
      container?.removeEventListener('mousemove', handleMove);
    };
  }, [isActive, dead, started, plats, score]);

  const handleClick = () => {
    if (!started || dead) {
      resetGame();
    }
  };

  // Render player with 3D effect
  const renderPlayer = () => (
    <div style={{
      position: 'absolute',
      left: player.x - 18,
      top: player.y - 14,
      width: 36,
      height: 28,
    }}>
      {/* Body */}
      <div style={{
        width: '100%',
        height: '100%',
        background: 'radial-gradient(circle at 40% 40%, #fef08a 0%, #facc15 50%, #ca8a04 100%)',
        borderRadius: '50% 50% 45% 45%',
        boxShadow: '0 4px 12px rgba(250,204,21,0.5), inset 2px 2px 4px rgba(255,255,255,0.5)',
        position: 'relative',
      }}>
        {/* Eyes */}
        <div style={{
          position: 'absolute',
          top: 6,
          left: 6,
          width: 10,
          height: 10,
          background: 'white',
          borderRadius: '50%',
          boxShadow: 'inset -1px -1px 2px rgba(0,0,0,0.1)',
        }}>
          <div style={{
            position: 'absolute',
            right: 1,
            top: 2,
            width: 5,
            height: 5,
            background: '#1f2937',
            borderRadius: '50%',
          }} />
        </div>
        <div style={{
          position: 'absolute',
          top: 6,
          right: 6,
          width: 10,
          height: 10,
          background: 'white',
          borderRadius: '50%',
          boxShadow: 'inset -1px -1px 2px rgba(0,0,0,0.1)',
        }}>
          <div style={{
            position: 'absolute',
            right: 1,
            top: 2,
            width: 5,
            height: 5,
            background: '#1f2937',
            borderRadius: '50%',
          }} />
        </div>
        {/* Mouth */}
        <div style={{
          position: 'absolute',
          bottom: 4,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 8,
          height: 4,
          background: '#ca8a04',
          borderRadius: '0 0 8px 8px',
        }} />
      </div>
    </div>
  );

  // Render platform with 3D effect
  const renderPlatform = (p, i) => {
    const colors = {
      normal: { main: '#22c55e', light: '#86efac', dark: '#15803d' },
      spring: { main: '#facc15', light: '#fef08a', dark: '#ca8a04' },
      breakable: { main: '#94a3b8', light: '#cbd5e1', dark: '#64748b' },
    };
    const c = colors[p.type];

    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: p.x - p.w / 2,
          top: p.y,
          width: p.w,
          height: 16,
          opacity: p.breaking ? 0.5 : 1,
          transition: 'opacity 0.2s',
        }}
      >
        <div style={{
          width: '100%',
          height: '100%',
          background: `linear-gradient(180deg, ${c.light} 0%, ${c.main} 40%, ${c.dark} 100%)`,
          borderRadius: 8,
          boxShadow: p.type === 'spring'
            ? `0 0 15px ${c.main}, inset 0 2px 4px rgba(255,255,255,0.4)`
            : 'inset 0 2px 4px rgba(255,255,255,0.3), 0 4px 8px rgba(0,0,0,0.2)',
        }}>
          {/* Shine */}
          <div style={{
            position: 'absolute',
            top: 2,
            left: 8,
            right: 8,
            height: 4,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
            borderRadius: 4,
          }} />
        </div>
        {/* Spring coil */}
        {p.type === 'spring' && (
          <div style={{
            position: 'absolute',
            top: -10,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 16,
            height: 12,
            background: 'linear-gradient(180deg, #f97316 0%, #ea580c 50%, #c2410c 100%)',
            borderRadius: '50% 50% 0 0',
            boxShadow: '0 -2px 8px rgba(249,115,22,0.5)',
          }} />
        )}
        {/* Breakable cracks */}
        {p.type === 'breakable' && (
          <>
            <div style={{
              position: 'absolute',
              top: '30%',
              left: '20%',
              width: 2,
              height: 8,
              background: '#475569',
              transform: 'rotate(20deg)',
            }} />
            <div style={{
              position: 'absolute',
              top: '40%',
              right: '25%',
              width: 2,
              height: 6,
              background: '#475569',
              transform: 'rotate(-30deg)',
            }} />
          </>
        )}
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #7c3aed 0%, #8b5cf6 30%, #a78bfa 60%, #c4b5fd 100%)',
        overflow: 'hidden',
      }}
    >
      {/* Decorative clouds */}
      {[...Array(5)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 60) % 100}%`,
          top: `${10 + (i * 15) % 50}%`,
          opacity: 0.3,
          display: 'flex',
          gap: -8,
        }}>
          {[20, 28, 22].map((s, j) => (
            <div key={j} style={{
              width: s,
              height: s * 0.6,
              background: 'white',
              borderRadius: '50%',
            }} />
          ))}
        </div>
      ))}

      {/* Score */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.3)',
        padding: '8px 24px',
        borderRadius: 20,
      }}>
        <span style={{
          color: 'white',
          fontWeight: 'bold',
          fontSize: 28,
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
        }}>
          {score}
        </span>
      </div>

      {/* Platforms */}
      {plats.map((p, i) => renderPlatform(p, i))}

      {/* Player */}
      {renderPlayer()}

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#a78bfa',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(167,139,250,0.5)',
            }}>
              PLATFORM JUMP
            </div>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              marginBottom: 24,
            }}>
              <div style={{
                width: 32,
                height: 24,
                background: 'radial-gradient(circle at 40% 40%, #fef08a, #facc15, #ca8a04)',
                borderRadius: '50% 50% 45% 45%',
                boxShadow: '0 4px 12px rgba(250,204,21,0.5)',
              }} />
              <div style={{
                width: 70,
                height: 14,
                background: 'linear-gradient(180deg, #86efac, #22c55e, #15803d)',
                borderRadius: 8,
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              MOVE TO JUMP HIGHER!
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
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              GAME OVER
            </div>
            <div style={{
              fontSize: 20,
              color: '#888',
              marginBottom: 4,
            }}>
              HEIGHT
            </div>
            <div style={{
              fontSize: 48,
              fontWeight: 'bold',
              color: '#fff',
              marginBottom: 12,
            }}>
              {score}
            </div>
            {score >= best && score > 0 && (
              <div style={{
                color: '#facc15',
                fontSize: 16,
                marginBottom: 8,
                textShadow: '0 0 10px rgba(250,204,21,0.5)',
              }}>
                NEW BEST!
              </div>
            )}
            <div style={{
              fontSize: 14,
              marginTop: 12,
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

export default PlatformJump;
