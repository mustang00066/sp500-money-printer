import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const TowerDefense = ({ isActive }) => {
  const [towers, setTowers] = useState([]);
  const [enemies, setEnemies] = useState([]);
  const [gold, setGold] = useState(100);
  const [lives, setLives] = useState(10);
  const [wave, setWave] = useState(1);
  const [started, setStarted] = useState(false);
  const [kills, setKills] = useState(0);

  const path = [
    { x: 0, y: 200 },
    { x: 150, y: 200 },
    { x: 150, y: 350 },
    { x: 250, y: 350 },
    { x: 250, y: 100 },
    { x: 350, y: 100 }
  ];

  const spots = [
    { x: 80, y: 130 },
    { x: 80, y: 280 },
    { x: 200, y: 200 },
    { x: 200, y: 420 },
    { x: 300, y: 250 }
  ];

  const resetGame = useCallback(() => {
    setTowers([]);
    setEnemies([]);
    setGold(100);
    setLives(10);
    setWave(1);
    setKills(0);
    setStarted(true);
    sounds.start();
  }, []);

  const getPos = useCallback((en) => {
    if (!en || en.pi >= path.length - 1) return path[path.length - 1];
    const c = path[en.pi], n = path[en.pi + 1];
    return { x: c.x + (n.x - c.x) * en.prog, y: c.y + (n.y - c.y) * en.prog };
  }, []);

  useEffect(() => {
    if (!isActive || lives <= 0 || !started) return;

    const loop = setInterval(() => {
      // Spawn enemies
      if (Math.random() < 0.025 * wave) {
        setEnemies(e => [...e, {
          id: Date.now() + Math.random(),
          pi: 0,
          prog: 0,
          hp: 30 + wave * 10,
          maxHp: 30 + wave * 10
        }]);
      }

      // Move enemies
      setEnemies(e => {
        const updated = [];
        let lostLife = false;

        for (const en of e) {
          if (en.pi >= path.length - 1) {
            lostLife = true;
            continue;
          }

          let prog = en.prog + 0.012;
          let pi = en.pi;
          if (prog >= 1) { prog = 0; pi++; }
          updated.push({ ...en, prog, pi });
        }

        if (lostLife) {
          setLives(l => {
            const newLives = l - 1;
            if (newLives <= 0) sounds.gameOver();
            else sounds.hit();
            return newLives;
          });
        }

        return updated;
      });

      // Tower attacks
      setTowers(currentTowers => {
        currentTowers.forEach(t => {
          setEnemies(e => {
            return e.map(en => {
              if (!en) return null;
              const pos = getPos(en);
              const dist = Math.sqrt((pos.x - t.x) ** 2 + (pos.y - t.y) ** 2);
              if (dist < 70 && Math.random() < 0.12) {
                const nhp = en.hp - 10;
                if (nhp <= 0) {
                  setGold(g => g + 10);
                  setKills(k => {
                    const newKills = k + 1;
                    if (newKills % 5 === 0) {
                      setWave(w => w + 1);
                      sounds.levelUp();
                    }
                    return newKills;
                  });
                  sounds.hit();
                  return null;
                }
                return { ...en, hp: nhp };
              }
              return en;
            }).filter(Boolean);
          });
        });
        return currentTowers;
      });
    }, 50);

    return () => clearInterval(loop);
  }, [isActive, lives, wave, started, getPos]);

  const build = (spot) => {
    if (!started) return;
    if (gold >= 40 && !towers.find(t => t.x === spot.x && t.y === spot.y)) {
      setTowers([...towers, { ...spot }]);
      setGold(g => g - 40);
      sounds.place();
    }
  };

  const handleClick = () => {
    if (!started || lives <= 0) {
      resetGame();
    }
  };

  // Render 3D tower
  const renderTower = (t, i) => (
    <div key={i} style={{
      position: 'absolute',
      left: t.x - 20,
      top: t.y - 28,
      width: 40,
      height: 56,
      zIndex: 6
    }}>
      {/* Tower base */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 4,
        width: 32,
        height: 24,
        background: 'linear-gradient(180deg, #6b7280 0%, #4b5563 50%, #374151 100%)',
        borderRadius: '4px 4px 0 0',
        boxShadow: 'inset 2px 0 4px rgba(255,255,255,0.2), inset -2px 0 4px rgba(0,0,0,0.3)',
      }} />
      {/* Tower body */}
      <div style={{
        position: 'absolute',
        bottom: 20,
        left: 8,
        width: 24,
        height: 28,
        background: 'linear-gradient(180deg, #9ca3af 0%, #6b7280 50%, #4b5563 100%)',
        borderRadius: '4px 4px 0 0',
        boxShadow: 'inset 2px 0 4px rgba(255,255,255,0.3), inset -2px 0 4px rgba(0,0,0,0.2)',
      }}>
        {/* Window */}
        <div style={{
          position: 'absolute',
          top: 6,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 8,
          height: 10,
          background: '#1e3a5f',
          borderRadius: '4px 4px 0 0',
          boxShadow: 'inset 0 0 4px rgba(59,130,246,0.5)',
        }} />
      </div>
      {/* Tower top */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 4,
        width: 32,
        height: 12,
        background: 'linear-gradient(180deg, #78716c 0%, #57534e 100%)',
        borderRadius: '2px 2px 0 0',
        boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
      }}>
        {/* Battlements */}
        {[0, 1, 2, 3].map(j => (
          <div key={j} style={{
            position: 'absolute',
            top: -6,
            left: 2 + j * 8,
            width: 6,
            height: 8,
            background: 'linear-gradient(180deg, #a8a29e 0%, #78716c 100%)',
          }} />
        ))}
      </div>
    </div>
  );

  // Render 3D enemy
  const renderEnemy = (en) => {
    const pos = getPos(en);
    return (
      <div key={en.id} style={{
        position: 'absolute',
        left: pos.x - 14,
        top: pos.y - 22,
        zIndex: 10
      }}>
        {/* Health bar */}
        <div style={{
          width: 28,
          height: 5,
          background: 'linear-gradient(180deg, #1f2937, #111827)',
          marginBottom: 3,
          borderRadius: 3,
          border: '1px solid #374151',
          overflow: 'hidden',
        }}>
          <div style={{
            width: `${(en.hp / en.maxHp) * 100}%`,
            height: '100%',
            background: 'linear-gradient(180deg, #f87171 0%, #ef4444 50%, #dc2626 100%)',
            borderRadius: 2,
            boxShadow: '0 0 4px rgba(239,68,68,0.5)',
          }} />
        </div>
        {/* Enemy body - spider-like creature */}
        <div style={{
          width: 28,
          height: 24,
          position: 'relative',
        }}>
          {/* Body */}
          <div style={{
            position: 'absolute',
            top: 4,
            left: 4,
            width: 20,
            height: 16,
            background: 'radial-gradient(circle at 40% 40%, #f87171 0%, #dc2626 50%, #991b1b 100%)',
            borderRadius: '50%',
            boxShadow: '0 2px 6px rgba(0,0,0,0.4), inset 2px 2px 4px rgba(255,255,255,0.2)',
          }}>
            {/* Eyes */}
            <div style={{
              position: 'absolute',
              top: 3,
              left: 3,
              width: 5,
              height: 5,
              background: 'radial-gradient(circle at 30% 30%, #fff, #fef08a)',
              borderRadius: '50%',
            }} />
            <div style={{
              position: 'absolute',
              top: 3,
              right: 3,
              width: 5,
              height: 5,
              background: 'radial-gradient(circle at 30% 30%, #fff, #fef08a)',
              borderRadius: '50%',
            }} />
          </div>
          {/* Legs */}
          {[-1, 1].map(side => (
            <div key={side} style={{
              position: 'absolute',
              top: 8,
              left: side === -1 ? 0 : 22,
              width: 6,
              height: 3,
              background: '#991b1b',
              borderRadius: 2,
            }} />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div onClick={handleClick} className="game-container" style={{
      background: 'linear-gradient(180deg, #14532d 0%, #166534 40%, #15803d 100%)'
    }}>
      {/* Grass texture */}
      {[...Array(20)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 17) % 100}%`,
          top: `${(i * 23) % 100}%`,
          width: 20,
          height: 8,
          background: 'rgba(34,197,94,0.3)',
          borderRadius: '50%',
          transform: `rotate(${i * 30}deg)`,
        }} />
      ))}

      {/* Path */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        <defs>
          <linearGradient id="pathGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#a8a29e" />
            <stop offset="50%" stopColor="#78716c" />
            <stop offset="100%" stopColor="#57534e" />
          </linearGradient>
        </defs>
        <path
          d={`M ${path.map(p => `${p.x},${p.y}`).join(' L ')}`}
          fill="none"
          stroke="#44403c"
          strokeWidth="34"
          strokeLinecap="round"
        />
        <path
          d={`M ${path.map(p => `${p.x},${p.y}`).join(' L ')}`}
          fill="none"
          stroke="url(#pathGrad)"
          strokeWidth="28"
          strokeLinecap="round"
        />
      </svg>

      {/* UI */}
      <div style={{ position: 'absolute', top: 8, left: 8, display: 'flex', gap: 8, zIndex: 20 }}>
        <div style={{
          color: '#fef08a',
          fontSize: 12,
          fontWeight: 'bold',
          background: 'linear-gradient(180deg, rgba(202,138,4,0.4), rgba(161,98,7,0.6))',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid rgba(250,204,21,0.3)',
          boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1)',
        }}>
          GOLD: {gold}
        </div>
        <div style={{
          color: '#fca5a5',
          fontSize: 12,
          fontWeight: 'bold',
          background: 'linear-gradient(180deg, rgba(185,28,28,0.4), rgba(127,29,29,0.6))',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid rgba(239,68,68,0.3)',
          boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1)',
        }}>
          LIVES: {lives}
        </div>
      </div>
      <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 8, zIndex: 20 }}>
        <div style={{
          color: '#93c5fd',
          fontSize: 12,
          fontWeight: 'bold',
          background: 'linear-gradient(180deg, rgba(37,99,235,0.4), rgba(29,78,216,0.6))',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid rgba(59,130,246,0.3)',
          boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1)',
        }}>
          WAVE: {wave}
        </div>
        <div style={{
          color: '#86efac',
          fontSize: 12,
          fontWeight: 'bold',
          background: 'linear-gradient(180deg, rgba(21,128,61,0.4), rgba(20,83,45,0.6))',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid rgba(34,197,94,0.3)',
          boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1)',
        }}>
          KILLS: {kills}
        </div>
      </div>

      {/* Tower cost hint */}
      {started && lives > 0 && (
        <div style={{
          position: 'absolute',
          bottom: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          color: '#fef08a',
          fontSize: 11,
          fontWeight: 'bold',
          background: 'linear-gradient(180deg, rgba(0,0,0,0.5), rgba(0,0,0,0.7))',
          padding: '8px 16px',
          borderRadius: 12,
          boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
        }}>
          TAP CIRCLES TO BUILD (40 GOLD)
        </div>
      )}

      {/* Build spots */}
      {spots.map((s, i) => {
        const hasTower = towers.find(t => t.x === s.x && t.y === s.y);
        return (
          <div
            key={i}
            onClick={(e) => { e.stopPropagation(); build(s); }}
            style={{
              position: 'absolute',
              left: s.x - 24,
              top: s.y - 24,
              width: 48,
              height: 48,
              borderRadius: '50%',
              border: hasTower ? 'none' : '3px dashed rgba(250,204,21,0.7)',
              background: hasTower ? 'transparent' : 'radial-gradient(circle, rgba(250,204,21,0.2) 0%, transparent 70%)',
              cursor: 'pointer',
              zIndex: 5,
              boxShadow: hasTower ? 'none' : '0 0 15px rgba(250,204,21,0.3)',
            }}
          />
        );
      })}

      {/* Towers */}
      {towers.map((t, i) => renderTower(t, i))}

      {/* Enemies */}
      {enemies.map(en => renderEnemy(en))}

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#22c55e',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
              fontWeight: 'bold',
            }}>
              TOWER DEFENSE
            </div>
            <div style={{ display: 'flex', gap: 16, marginBottom: 24, alignItems: 'flex-end' }}>
              {/* Mini tower preview */}
              <div style={{
                width: 36,
                height: 48,
                background: 'linear-gradient(180deg, #9ca3af 0%, #6b7280 50%, #4b5563 100%)',
                borderRadius: '4px 4px 0 0',
                boxShadow: '0 4px 8px rgba(0,0,0,0.4)',
                position: 'relative',
              }}>
                <div style={{
                  position: 'absolute',
                  top: 6,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 10,
                  height: 12,
                  background: '#1e3a5f',
                  borderRadius: '4px 4px 0 0',
                }} />
              </div>
              {/* Mini enemy preview */}
              <div style={{
                width: 28,
                height: 24,
                background: 'radial-gradient(circle at 40% 40%, #f87171, #dc2626, #991b1b)',
                borderRadius: '50%',
                boxShadow: '0 2px 8px rgba(220,38,38,0.5)',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              BUILD TOWERS TO STOP THE ENEMIES!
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
          </div>
        </div>
      )}

      {/* Game over overlay */}
      {lives <= 0 && started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 16,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              BASE DESTROYED!
            </div>
            <div style={{ display: 'flex', gap: 24, marginBottom: 16 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 12, color: '#888' }}>WAVE</div>
                <div style={{ fontSize: 32, fontWeight: 'bold', color: '#60a5fa' }}>{wave}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 12, color: '#888' }}>KILLS</div>
                <div style={{ fontSize: 32, fontWeight: 'bold', color: '#22c55e' }}>{kills}</div>
              </div>
            </div>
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

export default TowerDefense;
