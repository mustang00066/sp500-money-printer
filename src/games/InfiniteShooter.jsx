import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const InfiniteShooter = ({ isActive }) => {
  const [ship, setShip] = useState({ x: 175 });
  const [bullets, setBullets] = useState([]);
  const [enemies, setEnemies] = useState([]);
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(100);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [wave, setWave] = useState(1);
  const frameRef = useRef();
  const containerRef = useRef();
  const shootRef = useRef();
  const spawnRef = useRef();

  const resetGame = useCallback(() => {
    setShip({ x: 175 });
    setBullets([]);
    setEnemies([]);
    setScore(0);
    setHp(100);
    setWave(1);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || hp <= 0 || !started) return;

    const handleMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.touches?.[0]?.clientX || e.clientX;
      const x = clientX - rect.left;
      setShip({ x: Math.max(25, Math.min(325, x)) });
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('touchmove', handleMove, { passive: true });
      container.addEventListener('mousemove', handleMove);
    }

    shootRef.current = setInterval(() => {
      setBullets(b => [...b, { id: Date.now(), x: ship.x, y: 420 }]);
      sounds.tap();
    }, 250);

    spawnRef.current = setInterval(() => {
      const enemyHp = 10 + wave * 5;
      setEnemies(e => [...e, {
        id: Date.now(),
        x: Math.random() * 280 + 35,
        y: -30,
        hp: enemyHp,
        maxHp: enemyHp,
        type: Math.floor(Math.random() * 3)
      }]);
    }, Math.max(400, 1000 - wave * 100));

    const loop = () => {
      setBullets(b => b.map(x => ({ ...x, y: x.y - 10 })).filter(x => x.y > 0));

      setEnemies(e => {
        return e.map(enemy => {
          if (enemy.y > 480) {
            setHp(h => {
              const newHp = h - 15;
              if (newHp <= 0) {
                setBest(best => Math.max(best, score));
                sounds.gameOver();
              } else {
                sounds.wrong();
              }
              return newHp;
            });
            return null;
          }

          for (const bullet of bullets) {
            if (Math.abs(bullet.x - enemy.x) < 25 && Math.abs(bullet.y - enemy.y) < 25) {
              setBullets(b => b.filter(x => x.id !== bullet.id));
              if (enemy.hp <= 10) {
                setScore(s => {
                  const newScore = s + 10 * wave;
                  if (newScore > 0 && newScore % 200 === 0) {
                    setWave(w => w + 1);
                    sounds.levelUp();
                  }
                  return newScore;
                });
                sounds.collect();
                return null;
              }
              sounds.tap();
              return { ...enemy, hp: enemy.hp - 10 };
            }
          }
          return { ...enemy, y: enemy.y + 1.5 + wave * 0.3 };
        }).filter(Boolean);
      });

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameRef.current);
      clearInterval(shootRef.current);
      clearInterval(spawnRef.current);
      if (container) {
        container.removeEventListener('touchmove', handleMove);
        container.removeEventListener('mousemove', handleMove);
      }
    };
  }, [isActive, hp, started, ship.x, bullets, score, wave]);

  const handleContainerClick = () => {
    if (!started || hp <= 0) {
      resetGame();
    }
  };

  const enemyColors = [
    { bg: 'linear-gradient(135deg, #ef4444, #dc2626)', glow: '#ef4444' },
    { bg: 'linear-gradient(135deg, #a855f7, #9333ea)', glow: '#a855f7' },
    { bg: 'linear-gradient(135deg, #f97316, #ea580c)', glow: '#f97316' }
  ];

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className="game-container"
      style={{ background: 'linear-gradient(180deg, #0c0a1d 0%, #1e1b4b 50%, #312e81 100%)' }}
    >
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#818cf8', marginBottom: 20 }}>INFINITE SHOOTER</div>
            <div style={{
              width: 60,
              height: 40,
              background: 'linear-gradient(180deg, #60a5fa, #3b82f6)',
              clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)',
              marginBottom: 20,
              boxShadow: '0 0 20px #3b82f6'
            }} />
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              DRAG TO MOVE - AUTO FIRE
            </div>
            <div style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4' }}>
              TAP TO START
            </div>
            {best > 0 && (
              <div style={{ fontSize: 12, color: '#facc15', marginTop: 12 }}>
                BEST: {best}
              </div>
            )}
          </div>
        </div>
      )}

      {started && (
        <>
          {/* HUD */}
          <div style={{
            position: 'absolute',
            top: 8,
            left: 8,
            color: '#facc15',
            fontWeight: 'bold',
            fontSize: 18
          }}>
            {score}
          </div>
          <div style={{
            position: 'absolute',
            top: 8,
            right: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <span style={{ color: '#818cf8', fontSize: 12 }}>WAVE {wave}</span>
            <div style={{
              width: 60,
              height: 10,
              background: '#1f2937',
              borderRadius: 5,
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: `${hp}%`,
                background: hp > 30 ? 'linear-gradient(90deg, #22c55e, #4ade80)' : 'linear-gradient(90deg, #ef4444, #f87171)',
                transition: 'width 0.2s'
              }} />
            </div>
          </div>

          {/* Stars background effect */}
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${(i * 37) % 100}%`,
                top: `${(i * 53 + Date.now() / 50) % 100}%`,
                width: 2,
                height: 2,
                background: 'white',
                borderRadius: '50%',
                opacity: 0.5
              }}
            />
          ))}

          {/* Enemies */}
          {enemies.map(e => (
            <div
              key={e.id}
              style={{
                position: 'absolute',
                left: e.x - 18,
                top: e.y - 18,
                width: 36,
                height: 36,
                background: enemyColors[e.type].bg,
                borderRadius: 6,
                boxShadow: `0 0 15px ${enemyColors[e.type].glow}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <div style={{
                width: '80%',
                height: 4,
                background: '#1f2937',
                borderRadius: 2,
                marginTop: 2
              }}>
                <div style={{
                  height: '100%',
                  width: `${(e.hp / e.maxHp) * 100}%`,
                  background: '#4ade80',
                  borderRadius: 2
                }} />
              </div>
            </div>
          ))}

          {/* Bullets */}
          {bullets.map(b => (
            <div
              key={b.id}
              style={{
                position: 'absolute',
                left: b.x - 3,
                top: b.y,
                width: 6,
                height: 16,
                background: 'linear-gradient(180deg, #fde047, #facc15)',
                borderRadius: 3,
                boxShadow: '0 0 8px #facc15'
              }}
            />
          ))}

          {/* Ship */}
          <div style={{
            position: 'absolute',
            left: ship.x - 20,
            bottom: 50,
            width: 40,
            height: 50
          }}>
            {/* Ship body */}
            <div style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(180deg, #60a5fa 0%, #3b82f6 50%, #2563eb 100%)',
              clipPath: 'polygon(50% 0%, 100% 70%, 80% 100%, 20% 100%, 0% 70%)',
              boxShadow: '0 0 20px #3b82f6'
            }} />
            {/* Engine glow */}
            <div style={{
              position: 'absolute',
              bottom: -8,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 16,
              height: 12,
              background: 'linear-gradient(180deg, #f97316, #fbbf24)',
              borderRadius: '0 0 50% 50%',
              boxShadow: '0 4px 12px #f97316'
            }} />
          </div>
        </>
      )}

      {/* Game Over */}
      {hp <= 0 && started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 8 }}>GAME OVER</div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8 }}>
              {score}
            </div>
            <div style={{ fontSize: 14, color: '#818cf8', marginBottom: 8 }}>
              REACHED WAVE {wave}
            </div>
            {score >= best && score > 0 && (
              <div style={{ color: '#facc15', fontSize: 14, marginBottom: 8 }}>NEW BEST!</div>
            )}
            <div style={{ fontSize: 10, marginTop: 12, color: '#888', padding: '8px 16px', border: '1px solid #888' }}>
              TAP TO RETRY
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InfiniteShooter;
