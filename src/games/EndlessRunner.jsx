import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const EndlessRunner = ({ isActive }) => {
  const [player, setPlayer] = useState({ y: 380, vy: 0, jumping: false });
  const [obs, setObs] = useState([]);
  const [score, setScore] = useState(0);
  const [state, setState] = useState('idle');
  const [best, setBest] = useState(0);

  const resetGame = useCallback(() => {
    setPlayer({ y: 380, vy: 0, jumping: false });
    setObs([]);
    setScore(0);
    setState('playing');
    sounds.start();
  }, []);

  const jump = (e) => {
    e?.stopPropagation?.();
    if (state === 'idle') {
      resetGame();
      return;
    }
    if (state === 'dead') {
      resetGame();
      return;
    }
    if (!player.jumping) {
      setPlayer(p => ({ ...p, vy: -14, jumping: true }));
      sounds.jump();
    }
  };

  useEffect(() => {
    if (!isActive || state !== 'playing') return;
    const loop = setInterval(() => {
      setPlayer(p => {
        let y = p.y + p.vy;
        let vy = p.vy + 0.7;
        let jumping = p.jumping;
        if (y >= 380) {
          y = 380;
          vy = 0;
          if (jumping) sounds.land();
          jumping = false;
        }
        return { y, vy, jumping };
      });

      setObs(o => {
        let no = o.map(x => ({ ...x, x: x.x - 6 })).filter(x => x.x > -30);
        if (!no.length || no[no.length - 1].x < 200) {
          if (Math.random() < 0.03) {
            no.push({ x: 360, h: Math.random() > 0.5 ? 50 : 30, type: Math.random() > 0.5 ? 'cactus' : 'rock' });
          }
        }
        no.forEach(x => {
          if (x.x < 70 && x.x > 30 && player.y + 20 > 410 - x.h) {
            setState('dead');
            setBest(b => Math.max(b, score));
            sounds.gameOver();
          }
        });
        return no;
      });

      setScore(s => s + 1);
    }, 20);
    return () => clearInterval(loop);
  }, [isActive, state, player.y, player.jumping, score]);

  // Render player character with 3D effect
  const renderPlayer = () => (
    <div style={{
      position: 'absolute',
      left: 50,
      top: player.y,
      width: 36,
      height: 44,
    }}>
      {/* Body */}
      <div style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(135deg, #fca5a5 0%, #ef4444 40%, #b91c1c 100%)',
        borderRadius: 12,
        boxShadow: '0 4px 12px rgba(239,68,68,0.5), inset 2px 2px 4px rgba(255,255,255,0.3)',
        position: 'relative',
      }}>
        {/* Eyes */}
        <div style={{
          position: 'absolute',
          top: 8,
          left: 4,
          width: 12,
          height: 12,
          background: 'radial-gradient(circle at 40% 40%, #fff, #e5e5e5)',
          borderRadius: '50%',
          boxShadow: 'inset -1px -1px 2px rgba(0,0,0,0.1)',
        }}>
          <div style={{
            position: 'absolute',
            right: 2,
            top: 3,
            width: 5,
            height: 5,
            background: '#1f2937',
            borderRadius: '50%',
          }} />
        </div>
        <div style={{
          position: 'absolute',
          top: 8,
          right: 4,
          width: 12,
          height: 12,
          background: 'radial-gradient(circle at 40% 40%, #fff, #e5e5e5)',
          borderRadius: '50%',
          boxShadow: 'inset -1px -1px 2px rgba(0,0,0,0.1)',
        }}>
          <div style={{
            position: 'absolute',
            right: 2,
            top: 3,
            width: 5,
            height: 5,
            background: '#1f2937',
            borderRadius: '50%',
          }} />
        </div>
        {/* Smile */}
        <div style={{
          position: 'absolute',
          bottom: 10,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 14,
          height: 7,
          borderBottom: '3px solid #7f1d1d',
          borderRadius: '0 0 10px 10px',
        }} />
        {/* Cheeks */}
        <div style={{
          position: 'absolute',
          top: 18,
          left: 2,
          width: 8,
          height: 4,
          background: 'rgba(255,182,193,0.6)',
          borderRadius: '50%',
        }} />
        <div style={{
          position: 'absolute',
          top: 18,
          right: 2,
          width: 8,
          height: 4,
          background: 'rgba(255,182,193,0.6)',
          borderRadius: '50%',
        }} />
      </div>
    </div>
  );

  // Render obstacle with 3D effect
  const renderObstacle = (o, i) => {
    if (o.type === 'cactus') {
      return (
        <div key={i} style={{
          position: 'absolute',
          left: o.x,
          bottom: 56,
          width: 28,
          height: o.h,
        }}>
          {/* Main trunk */}
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 8,
            width: 12,
            height: o.h,
            background: 'linear-gradient(90deg, #15803d 0%, #22c55e 40%, #16a34a 100%)',
            borderRadius: '6px 6px 0 0',
            boxShadow: 'inset 2px 0 4px rgba(255,255,255,0.2), inset -2px 0 4px rgba(0,0,0,0.2)',
          }} />
          {/* Left arm */}
          {o.h > 35 && (
            <div style={{
              position: 'absolute',
              bottom: o.h * 0.4,
              left: 0,
              width: 10,
              height: 18,
              background: 'linear-gradient(90deg, #15803d 0%, #22c55e 60%, #16a34a 100%)',
              borderRadius: 6,
              boxShadow: 'inset 1px 0 2px rgba(255,255,255,0.2)',
            }} />
          )}
          {/* Right arm */}
          {o.h > 40 && (
            <div style={{
              position: 'absolute',
              bottom: o.h * 0.6,
              right: 0,
              width: 10,
              height: 14,
              background: 'linear-gradient(-90deg, #15803d 0%, #22c55e 60%, #16a34a 100%)',
              borderRadius: 6,
              boxShadow: 'inset -1px 0 2px rgba(255,255,255,0.2)',
            }} />
          )}
        </div>
      );
    } else {
      // Rock
      return (
        <div key={i} style={{
          position: 'absolute',
          left: o.x,
          bottom: 56,
          width: 30,
          height: o.h,
          background: 'linear-gradient(180deg, #9ca3af 0%, #6b7280 50%, #4b5563 100%)',
          borderRadius: '8px 12px 4px 4px',
          boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.3), inset -2px -2px 4px rgba(0,0,0,0.3), 0 2px 8px rgba(0,0,0,0.3)',
        }}>
          <div style={{
            position: 'absolute',
            top: 4,
            left: 4,
            width: 8,
            height: 4,
            background: 'rgba(255,255,255,0.3)',
            borderRadius: '50%',
          }} />
        </div>
      );
    }
  };

  return (
    <div onClick={jump} className="game-container" style={{
      background: 'linear-gradient(180deg, #0c4a6e 0%, #0369a1 30%, #f97316 70%, #fb923c 100%)',
      overflow: 'hidden',
    }}>
      {/* Sun */}
      <div style={{
        position: 'absolute',
        right: 40,
        top: 60,
        width: 60,
        height: 60,
        background: 'radial-gradient(circle at 40% 40%, #fef08a 0%, #fbbf24 50%, #f59e0b 100%)',
        borderRadius: '50%',
        boxShadow: '0 0 40px rgba(251,191,36,0.6), 0 0 80px rgba(251,191,36,0.3)',
      }} />

      {/* Clouds */}
      {[30, 150, 280].map((x, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: x,
          top: 80 + i * 30,
          display: 'flex',
          gap: -10,
        }}>
          {[16, 24, 20].map((size, j) => (
            <div key={j} style={{
              width: size,
              height: size * 0.6,
              background: 'rgba(255,255,255,0.8)',
              borderRadius: '50%',
              boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.1)',
            }} />
          ))}
        </div>
      ))}

      {/* Ground */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: 60,
        background: 'linear-gradient(180deg, #a16207 0%, #854d0e 50%, #713f12 100%)',
        boxShadow: 'inset 0 4px 8px rgba(255,255,255,0.2)',
      }}>
        {/* Ground texture */}
        {[...Array(20)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            left: `${i * 5 + 2}%`,
            top: 8 + (i % 3) * 4,
            width: 6,
            height: 3,
            background: 'rgba(113,63,18,0.5)',
            borderRadius: '50%',
          }} />
        ))}
      </div>

      {/* Player */}
      {renderPlayer()}

      {/* Obstacles */}
      {obs.map((o, i) => renderObstacle(o, i))}

      {/* Score */}
      <div style={{
        position: 'absolute',
        top: 16,
        right: 16,
        background: 'rgba(0,0,0,0.4)',
        padding: '8px 16px',
        borderRadius: 12,
        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
      }}>
        <span style={{
          color: '#fff',
          fontSize: 20,
          fontWeight: 'bold',
          textShadow: '0 1px 2px rgba(0,0,0,0.5)',
        }}>
          {score}
        </span>
      </div>

      {state === 'idle' && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              ENDLESS RUNNER
            </div>
            <div style={{ marginBottom: 24 }}>
              {/* Mini player preview */}
              <div style={{
                width: 50,
                height: 60,
                background: 'linear-gradient(135deg, #fca5a5, #ef4444, #b91c1c)',
                borderRadius: 16,
                margin: '0 auto',
                boxShadow: '0 4px 12px rgba(239,68,68,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ width: 10, height: 10, background: 'white', borderRadius: '50%' }} />
                  <div style={{ width: 10, height: 10, background: 'white', borderRadius: '50%' }} />
                </div>
              </div>
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              TAP TO JUMP OVER OBSTACLES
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
              <div style={{ fontSize: 12, color: '#facc15', marginTop: 16 }}>
                BEST: {best}
              </div>
            )}
          </div>
        </div>
      )}

      {state === 'dead' && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 16,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              GAME OVER
            </div>
            <div style={{
              fontSize: 48,
              color: '#fff',
              fontWeight: 'bold',
              marginBottom: 8,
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

export default EndlessRunner;
