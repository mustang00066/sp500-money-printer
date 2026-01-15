import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const SpaceInvaders = ({ isActive }) => {
  const [player, setPlayer] = useState(175);
  const [bullets, setBullets] = useState([]);
  const [aliens, setAliens] = useState([]);
  const [dir, setDir] = useState(1);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [explosions, setExplosions] = useState([]);

  const alienTypes = [
    { color: '#22c55e', lightColor: '#86efac', darkColor: '#15803d', type: 'squid' },
    { color: '#60a5fa', lightColor: '#93c5fd', darkColor: '#1d4ed8', type: 'crab' },
    { color: '#f472b6', lightColor: '#fbcfe8', darkColor: '#be185d', type: 'octopus' },
    { color: '#fbbf24', lightColor: '#fef08a', darkColor: '#b45309', type: 'jellyfish' },
  ];

  const initAliens = useCallback(() => {
    const a = [];
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 8; c++)
        a.push({ id: r * 8 + c, x: c * 40 + 30, y: r * 40 + 70, type: r });
    return a;
  }, []);

  const resetGame = useCallback(() => {
    setAliens(initAliens());
    setBullets([]);
    setExplosions([]);
    setPlayer(175);
    setScore(0);
    setDir(1);
    setOver(false);
    setStarted(true);
    sounds.start();
  }, [initAliens]);

  const shoot = (e) => {
    if (!started) {
      resetGame();
      return;
    }
    if (over) {
      resetGame();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setPlayer(Math.max(20, Math.min(330, x)));
    setBullets(b => [...b, { id: Date.now(), x: player, y: 420 }]);
    sounds.shoot();
  };

  useEffect(() => {
    if (!isActive || over || !started) return;
    let tick = 0;

    const loop = setInterval(() => {
      setBullets(b => b.map(x => ({ ...x, y: x.y - 8 })).filter(x => x.y > 0));

      // Clean up explosions
      setExplosions(exp => exp.filter(e => Date.now() - e.time < 300));

      setBullets(curr => {
        return curr.filter(b => {
          let hit = false;
          setAliens(a => a.filter(al => {
            if (Math.abs(b.x - al.x - 15) < 20 && Math.abs(b.y - al.y - 15) < 20) {
              hit = true;
              setScore(s => s + 10 * (4 - al.type));
              setExplosions(exp => [...exp, { id: al.id, x: al.x, y: al.y, time: Date.now() }]);
              sounds.explosion();
              return false;
            }
            return true;
          }));
          return !hit;
        });
      });

      tick++;
      if (tick > 12) {
        tick = 0;
        setAliens(a => {
          if (a.length === 0) {
            sounds.victory();
            return a;
          }
          const rev = a.some(x => (dir > 0 && x.x > 290) || (dir < 0 && x.x < 20));
          if (rev) {
            setDir(d => -d);
            return a.map(x => {
              const newY = x.y + 25;
              if (newY > 360) {
                setOver(true);
                sounds.gameOver();
              }
              return { ...x, y: newY };
            });
          }
          return a.map(x => ({ ...x, x: x.x + dir * 12 }));
        });
      }
    }, 50);

    return () => clearInterval(loop);
  }, [isActive, over, started, dir]);

  // Render a modern alien
  const renderAlien = (alien) => {
    const { color, lightColor, darkColor, type } = alienTypes[alien.type];

    return (
      <div key={alien.id} style={{
        position: 'absolute',
        left: alien.x,
        top: alien.y,
        width: 30,
        height: 30,
      }}>
        {/* Alien body */}
        <div style={{
          width: 30,
          height: 26,
          background: `radial-gradient(ellipse at 30% 30%, ${lightColor} 0%, ${color} 50%, ${darkColor} 100%)`,
          borderRadius: type === 'squid' ? '50% 50% 30% 30%' : type === 'crab' ? '30%' : '50%',
          boxShadow: `0 0 10px ${color}, inset -3px -3px 8px rgba(0,0,0,0.3), inset 2px 2px 6px rgba(255,255,255,0.3)`,
          position: 'relative',
        }}>
          {/* Eyes */}
          <div style={{
            position: 'absolute',
            top: 8,
            left: 6,
            width: 6,
            height: 8,
            background: 'white',
            borderRadius: '50%',
            boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.2)',
          }}>
            <div style={{
              position: 'absolute',
              top: 2,
              left: 2,
              width: 3,
              height: 4,
              background: '#000',
              borderRadius: '50%',
            }} />
          </div>
          <div style={{
            position: 'absolute',
            top: 8,
            right: 6,
            width: 6,
            height: 8,
            background: 'white',
            borderRadius: '50%',
            boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.2)',
          }}>
            <div style={{
              position: 'absolute',
              top: 2,
              left: 2,
              width: 3,
              height: 4,
              background: '#000',
              borderRadius: '50%',
            }} />
          </div>
        </div>

        {/* Tentacles/legs */}
        {type === 'squid' && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 3 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 4,
                height: 8,
                background: `linear-gradient(180deg, ${color}, ${darkColor})`,
                borderRadius: '0 0 50% 50%',
              }} />
            ))}
          </div>
        )}
        {type === 'crab' && (
          <>
            <div style={{
              position: 'absolute',
              left: -6,
              top: 8,
              width: 8,
              height: 4,
              background: color,
              borderRadius: '50%',
            }} />
            <div style={{
              position: 'absolute',
              right: -6,
              top: 8,
              width: 8,
              height: 4,
              background: color,
              borderRadius: '50%',
            }} />
          </>
        )}
      </div>
    );
  };

  // Render explosion effect
  const renderExplosion = (exp) => {
    const age = (Date.now() - exp.time) / 300;
    return (
      <div key={exp.id} style={{
        position: 'absolute',
        left: exp.x,
        top: exp.y,
        pointerEvents: 'none',
      }}>
        {[...Array(8)].map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const dist = 20 * age;
          return (
            <div key={i} style={{
              position: 'absolute',
              left: 15 + Math.cos(angle) * dist,
              top: 15 + Math.sin(angle) * dist,
              width: 6 * (1 - age),
              height: 6 * (1 - age),
              background: i % 2 === 0 ? '#fbbf24' : '#ef4444',
              borderRadius: '50%',
              opacity: 1 - age,
            }} />
          );
        })}
      </div>
    );
  };

  // Render player ship
  const renderShip = () => (
    <div style={{
      position: 'absolute',
      bottom: 35,
      left: player - 20,
      width: 40,
      height: 30,
    }}>
      {/* Ship body */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 5,
        width: 30,
        height: 18,
        background: 'linear-gradient(180deg, #60a5fa 0%, #3b82f6 50%, #1d4ed8 100%)',
        borderRadius: '8px 8px 4px 4px',
        boxShadow: '0 0 15px rgba(59,130,246,0.5), inset 0 2px 4px rgba(255,255,255,0.3)',
      }} />
      {/* Cockpit */}
      <div style={{
        position: 'absolute',
        bottom: 12,
        left: 12,
        width: 16,
        height: 20,
        background: 'linear-gradient(180deg, #93c5fd 0%, #60a5fa 100%)',
        borderRadius: '50% 50% 20% 20%',
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.5)',
      }}>
        {/* Cockpit glass */}
        <div style={{
          position: 'absolute',
          top: 3,
          left: 3,
          width: 10,
          height: 10,
          background: 'rgba(255,255,255,0.3)',
          borderRadius: '50%',
        }} />
      </div>
      {/* Engine glow */}
      <div style={{
        position: 'absolute',
        bottom: -4,
        left: 10,
        width: 8,
        height: 8,
        background: 'radial-gradient(circle, #fbbf24 0%, #f97316 50%, transparent 100%)',
        borderRadius: '50%',
        animation: 'pulse 0.5s infinite alternate',
      }} />
      <div style={{
        position: 'absolute',
        bottom: -4,
        right: 10,
        width: 8,
        height: 8,
        background: 'radial-gradient(circle, #fbbf24 0%, #f97316 50%, transparent 100%)',
        borderRadius: '50%',
        animation: 'pulse 0.5s infinite alternate',
      }} />
      {/* Wings */}
      <div style={{
        position: 'absolute',
        bottom: 2,
        left: 0,
        width: 8,
        height: 12,
        background: 'linear-gradient(90deg, #1d4ed8, #3b82f6)',
        borderRadius: '2px 0 0 2px',
      }} />
      <div style={{
        position: 'absolute',
        bottom: 2,
        right: 0,
        width: 8,
        height: 12,
        background: 'linear-gradient(90deg, #3b82f6, #1d4ed8)',
        borderRadius: '0 2px 2px 0',
      }} />
    </div>
  );

  return (
    <div onClick={shoot} className="game-container" style={{
      background: 'linear-gradient(180deg, #0a0a1a 0%, #1a1a3a 50%, #0a0a1a 100%)',
      cursor: 'crosshair',
      overflow: 'hidden',
    }}>
      {/* Animated stars */}
      {[...Array(50)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 37) % 100}%`,
          top: `${(i * 61) % 100}%`,
          width: i % 3 === 0 ? 3 : 2,
          height: i % 3 === 0 ? 3 : 2,
          background: `radial-gradient(circle, white ${i % 3 === 0 ? '50%' : '30%'}, transparent 100%)`,
          borderRadius: '50%',
          opacity: 0.4 + (i % 5) * 0.15,
        }} />
      ))}

      {/* Nebula effect */}
      <div style={{
        position: 'absolute',
        top: 100,
        left: 50,
        width: 200,
        height: 150,
        background: 'radial-gradient(ellipse, rgba(139,92,246,0.1) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* HUD */}
      <div style={{
        position: 'absolute',
        top: 12,
        left: 12,
        background: 'rgba(0,0,0,0.6)',
        padding: '6px 14px',
        borderRadius: 20,
        border: '1px solid rgba(34,197,94,0.5)',
      }}>
        <span style={{ color: '#22c55e', fontSize: 14, fontWeight: 'bold' }}>
          SCORE: {score}
        </span>
      </div>

      <div style={{
        position: 'absolute',
        top: 12,
        right: 12,
        background: 'rgba(0,0,0,0.6)',
        padding: '6px 14px',
        borderRadius: 20,
        border: '1px solid rgba(251,191,36,0.5)',
      }}>
        <span style={{ color: '#fbbf24', fontSize: 14, fontWeight: 'bold' }}>
          HI: {Math.max(score, 1000)}
        </span>
      </div>

      {/* Aliens */}
      {aliens.map(renderAlien)}

      {/* Explosions */}
      {explosions.map(renderExplosion)}

      {/* Bullets */}
      {bullets.map(b => (
        <div key={b.id} style={{
          position: 'absolute',
          left: b.x - 3,
          top: b.y,
          width: 6,
          height: 16,
          background: 'linear-gradient(180deg, #22c55e, #86efac)',
          borderRadius: 3,
          boxShadow: '0 0 10px #22c55e, 0 0 20px #22c55e',
        }} />
      ))}

      {/* Player ship */}
      {renderShip()}

      {/* Shields */}
      {[50, 145, 240].map((sx, i) => (
        <div key={i} style={{
          position: 'absolute',
          bottom: 75,
          left: sx,
          width: 50,
          height: 30,
          background: 'linear-gradient(180deg, #22c55e, #15803d)',
          clipPath: 'polygon(10% 0%, 90% 0%, 100% 100%, 0% 100%)',
          boxShadow: '0 0 15px rgba(34,197,94,0.4)',
          opacity: 0.8,
        }}>
          <div style={{
            position: 'absolute',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 20,
            height: 15,
            background: '#0a0a1a',
            borderRadius: '0 0 50% 50%',
          }} />
        </div>
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 24,
              color: '#22c55e',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
            }}>
              SPACE INVADERS
            </div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
              {alienTypes.map((a, i) => (
                <div key={i} style={{
                  width: 30,
                  height: 26,
                  background: `radial-gradient(ellipse at 30% 30%, ${a.lightColor}, ${a.color}, ${a.darkColor})`,
                  borderRadius: '50%',
                  boxShadow: `0 0 8px ${a.color}`,
                }} />
              ))}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              DEFEND EARTH FROM THE ALIEN INVASION!
            </div>
            <div style={{
              fontSize: 14,
              color: '#22c55e',
              padding: '12px 24px',
              border: '2px solid #22c55e',
              borderRadius: 8,
            }}>
              TAP TO SHOOT
            </div>
          </div>
        </div>
      )}

      {(over || aliens.length === 0) && started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: aliens.length > 0 ? '#ef4444' : '#22c55e',
              marginBottom: 16,
            }}>
              {aliens.length > 0 ? 'GAME OVER' : 'VICTORY!'}
            </div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            <div style={{
              fontSize: 12,
              marginTop: 20,
              color: '#4ade80',
              padding: '10px 20px',
              border: '2px solid #4ade80',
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

export default SpaceInvaders;
