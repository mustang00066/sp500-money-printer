import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const GravitySwitch = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 50, y: 240, vy: 0, up: false });
  const [obs, setObs] = useState([]);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const containerRef = useRef(null);

  const resetGame = useCallback(() => {
    setPlayer({ x: 50, y: 240, vy: 0, up: false });
    setObs([]);
    setScore(0);
    setDead(false);
    setStarted(true);
    sounds.start();
  }, []);

  const flip = (e) => {
    e?.stopPropagation?.();
    if (!started) return;
    if (dead) {
      resetGame();
      return;
    }
    setPlayer(p => ({ ...p, up: !p.up, vy: 0 }));
    sounds.jump();
  };

  useEffect(() => {
    if (!isActive || dead || !started) return;

    const loop = setInterval(() => {
      setPlayer(p => {
        const g = p.up ? -0.5 : 0.5;
        let vy = p.vy + g;
        let y = p.y + vy;

        if (y < 20 || y > 460) {
          setDead(true);
          setBest(b => Math.max(b, score));
          sounds.gameOver();
          return p;
        }
        return { ...p, y, vy };
      });

      setObs(o => {
        let n = o.map(x => ({ ...x, x: x.x - 4 })).filter(x => x.x > -60);

        if (!n.length || n[n.length - 1].x < 180) {
          const top = Math.random() > 0.5;
          n.push({
            id: Date.now(),
            x: 380,
            y: top ? 0 : 360,
            h: Math.random() * 100 + 80
          });
        }

        // Collision check
        n.forEach(ob => {
          const playerY = player.y;
          if (ob.x < 80 && ob.x > 20) {
            if (ob.y === 0 && playerY < ob.h + 20) {
              setDead(true);
              setBest(b => Math.max(b, score));
              sounds.gameOver();
            } else if (ob.y === 360 && playerY > 480 - ob.h - 20) {
              setDead(true);
              setBest(b => Math.max(b, score));
              sounds.gameOver();
            }
          }
        });

        return n;
      });

      setScore(s => s + 1);
    }, 20);

    return () => clearInterval(loop);
  }, [isActive, dead, started, player.y, score]);

  const handleClick = () => {
    if (!started || dead) {
      resetGame();
    } else {
      flip();
    }
  };

  // Render 3D player
  const renderPlayer = () => (
    <div style={{
      position: 'absolute',
      left: 50 - 18,
      top: player.y - 14,
      width: 36,
      height: 28,
      transform: `rotate(${player.up ? 180 : 0}deg)`,
      transition: 'transform 0.15s ease-out',
    }}>
      {/* Body */}
      <div style={{
        width: 36,
        height: 24,
        background: 'radial-gradient(circle at 40% 40%, #5eead4 0%, #14b8a6 50%, #0d9488 100%)',
        borderRadius: '50% 50% 40% 40%',
        boxShadow: '0 0 20px rgba(20,184,166,0.6), inset -3px -3px 6px rgba(0,0,0,0.2), inset 3px 3px 6px rgba(255,255,255,0.3)',
      }}>
        {/* Eyes */}
        <div style={{
          position: 'absolute',
          top: 5,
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
            background: '#0f172a',
            borderRadius: '50%',
          }} />
        </div>
        <div style={{
          position: 'absolute',
          top: 5,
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
            background: '#0f172a',
            borderRadius: '50%',
          }} />
        </div>
      </div>
      {/* Direction indicator */}
      <div style={{
        position: 'absolute',
        left: '50%',
        bottom: -10,
        transform: 'translateX(-50%)',
        width: 0,
        height: 0,
        borderLeft: '8px solid transparent',
        borderRight: '8px solid transparent',
        borderTop: '12px solid #14b8a6',
        filter: 'drop-shadow(0 0 4px rgba(20,184,166,0.6))',
      }} />
    </div>
  );

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
        cursor: 'pointer'
      }}
    >
      {/* Background grid lines */}
      {[...Array(20)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${i * 5}%`,
          height: 1,
          background: 'rgba(71,85,105,0.2)',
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
        fontSize: 32,
        zIndex: 10,
        textShadow: '0 0 15px rgba(20,184,166,0.5)',
      }}>
        {score}
      </div>

      {/* Gravity indicator */}
      <div style={{
        position: 'absolute',
        top: 16,
        right: 16,
        color: player.up ? '#60a5fa' : '#f97316',
        fontSize: 14,
        fontWeight: 'bold',
        background: player.up
          ? 'linear-gradient(180deg, rgba(37,99,235,0.3), rgba(29,78,216,0.5))'
          : 'linear-gradient(180deg, rgba(234,88,12,0.3), rgba(194,65,12,0.5))',
        padding: '6px 12px',
        borderRadius: 8,
        boxShadow: `0 0 10px ${player.up ? 'rgba(96,165,250,0.3)' : 'rgba(249,115,22,0.3)'}`,
      }}>
        {player.up ? '↑ UP' : '↓ DOWN'}
      </div>

      {/* Ceiling and floor lines */}
      <div style={{
        position: 'absolute',
        top: 15,
        left: 0,
        right: 0,
        height: 6,
        background: 'linear-gradient(180deg, #4b5563, #374151)',
        boxShadow: '0 2px 10px rgba(0,0,0,0.5)',
      }} />
      <div style={{
        position: 'absolute',
        bottom: 15,
        left: 0,
        right: 0,
        height: 6,
        background: 'linear-gradient(180deg, #374151, #4b5563)',
        boxShadow: '0 -2px 10px rgba(0,0,0,0.5)',
      }} />

      {/* Obstacles */}
      {obs.map(o => (
        <div
          key={o.id}
          style={{
            position: 'absolute',
            left: o.x,
            top: o.y,
            width: 50,
            height: o.h,
            background: o.y === 0
              ? 'linear-gradient(180deg, #b91c1c 0%, #ef4444 70%, #fca5a5 100%)'
              : 'linear-gradient(180deg, #fca5a5 0%, #ef4444 30%, #b91c1c 100%)',
            borderRadius: o.y === 0 ? '0 0 12px 12px' : '12px 12px 0 0',
            boxShadow: '0 0 20px rgba(239,68,68,0.4), inset 2px 0 4px rgba(255,255,255,0.2), inset -2px 0 4px rgba(0,0,0,0.2)',
          }}
        />
      ))}

      {/* Player */}
      {renderPlayer()}

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#14b8a6',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(20,184,166,0.5)',
              fontWeight: 'bold',
            }}>
              GRAVITY SWITCH
            </div>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              marginBottom: 24
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 32,
                  height: 24,
                  background: 'radial-gradient(circle at 40% 40%, #5eead4, #14b8a6, #0d9488)',
                  borderRadius: '50% 50% 40% 40%',
                  boxShadow: '0 0 15px rgba(20,184,166,0.6)',
                }} />
                <div style={{ color: '#888', fontSize: 12 }}>TAP TO FLIP</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{
                  width: 35,
                  height: 55,
                  background: 'linear-gradient(180deg, #b91c1c, #ef4444, #fca5a5)',
                  borderRadius: '0 0 8px 8px',
                  boxShadow: '0 0 10px rgba(239,68,68,0.4)',
                }} />
                <div style={{
                  width: 35,
                  height: 55,
                  background: 'linear-gradient(180deg, #fca5a5, #ef4444, #b91c1c)',
                  borderRadius: '8px 8px 0 0',
                  marginTop: 35,
                  boxShadow: '0 0 10px rgba(239,68,68,0.4)',
                }} />
              </div>
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              AVOID THE OBSTACLES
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

export default GravitySwitch;
