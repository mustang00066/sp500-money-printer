import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const BossRush = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 175, hp: 100 });
  const [boss, setBoss] = useState({ x: 175, hp: 500, phase: 1 });
  const [bullets, setBullets] = useState([]);
  const [bossBullets, setBossBullets] = useState([]);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [bossDefeated, setBossDefeated] = useState(false);
  const [best, setBest] = useState(0);
  const frameRef = useRef();
  const bossShootRef = useRef();
  const containerRef = useRef();

  const resetGame = useCallback(() => {
    setPlayer({ x: 175, hp: 100 });
    setBoss({ x: 175, hp: 500, phase: 1 });
    setBullets([]);
    setBossBullets([]);
    setScore(0);
    setBossDefeated(false);
    setStarted(true);
    sounds.start();
  }, []);

  const shoot = (e) => {
    if (!started || player.hp <= 0 || bossDefeated) return;

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.clientX || e.touches?.[0]?.clientX;
      const newX = Math.max(25, Math.min(325, clientX - rect.left));
      setPlayer(p => ({ ...p, x: newX }));
    }

    setBullets(b => [...b, { id: Date.now(), x: player.x, y: 420 }]);
    sounds.tap();
  };

  useEffect(() => {
    if (!isActive || player.hp <= 0 || bossDefeated || !started) return;

    bossShootRef.current = setInterval(() => {
      const count = boss.phase * 3;
      const newBullets = [];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI / (count + 1)) * (i + 1);
        newBullets.push({
          id: Date.now() + i,
          x: boss.x,
          y: 120,
          vx: Math.cos(angle) * (2 + boss.phase),
          vy: Math.sin(angle) * (2 + boss.phase)
        });
      }
      setBossBullets(b => [...b, ...newBullets]);
      sounds.wrong();
    }, boss.phase === 1 ? 1200 : 800);

    const loop = () => {
      // Move player bullets
      setBullets(b => b.map(x => ({ ...x, y: x.y - 12 })).filter(x => x.y > 0));

      // Check bullet hits on boss
      setBullets(b => {
        return b.filter(bullet => {
          if (Math.abs(bullet.x - boss.x) < 50 && bullet.y < 120) {
            setBoss(bo => {
              const newHp = bo.hp - 15;
              const newPhase = newHp < 250 ? 2 : 1;
              setScore(s => s + 15);

              if (newHp <= 0) {
                setBossDefeated(true);
                setBest(best => Math.max(best, score + 500));
                sounds.levelUp();
              } else {
                sounds.collect();
              }

              return { ...bo, hp: Math.max(0, newHp), phase: newPhase };
            });
            return false;
          }
          return true;
        });
      });

      // Move boss bullets
      setBossBullets(b => b.map(x => ({
        ...x,
        x: x.x + x.vx,
        y: x.y + x.vy
      })).filter(x => x.y < 520 && x.x > -20 && x.x < 370));

      // Check boss bullets hitting player
      setBossBullets(b => {
        b.forEach(bullet => {
          if (Math.abs(bullet.x - player.x) < 25 && Math.abs(bullet.y - 430) < 30) {
            setPlayer(p => {
              const newHp = p.hp - 12;
              if (newHp <= 0) {
                setBest(best => Math.max(best, score));
                sounds.gameOver();
              } else {
                sounds.wrong();
              }
              return { ...p, hp: Math.max(0, newHp) };
            });
          }
        });
        return b;
      });

      // Boss movement
      setBoss(b => ({
        ...b,
        x: 175 + Math.sin(Date.now() / (b.phase === 1 ? 600 : 400)) * 120
      }));

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameRef.current);
      clearInterval(bossShootRef.current);
    };
  }, [isActive, player.hp, player.x, boss.hp, boss.x, boss.phase, started, bossDefeated, score]);

  const handleContainerClick = (e) => {
    if (!started || player.hp <= 0 || bossDefeated) {
      resetGame();
    } else {
      shoot(e);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className="game-container"
      style={{ background: 'linear-gradient(180deg, #0f0f23 0%, #1a1a3e 100%)', cursor: 'crosshair' }}
    >
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#f87171', marginBottom: 20 }}>BOSS RUSH</div>
            <div style={{
              width: 80,
              height: 50,
              background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
              boxShadow: '0 0 30px #7c3aed'
            }}>
              <div style={{
                width: 20,
                height: 20,
                background: '#ef4444',
                borderRadius: '50%',
                boxShadow: '0 0 10px #ef4444'
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              TAP TO SHOOT AND MOVE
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
          {/* Score */}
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

          {/* Player HP */}
          <div style={{
            position: 'absolute',
            top: 8,
            right: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}>
            <span style={{ color: '#4ade80', fontSize: 12 }}>HP</span>
            <div style={{
              width: 50,
              height: 8,
              background: '#1f2937',
              borderRadius: 4
            }}>
              <div style={{
                height: '100%',
                width: `${player.hp}%`,
                background: player.hp > 30 ? '#22c55e' : '#ef4444',
                borderRadius: 4
              }} />
            </div>
          </div>

          {/* Boss HP bar */}
          <div style={{
            position: 'absolute',
            top: 35,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 200,
            textAlign: 'center'
          }}>
            <div style={{
              color: boss.phase === 2 ? '#ef4444' : '#a855f7',
              fontSize: 10,
              marginBottom: 4
            }}>
              {boss.phase === 2 ? 'ENRAGED!' : 'BOSS'}
            </div>
            <div style={{
              width: '100%',
              height: 12,
              background: '#1f2937',
              borderRadius: 6,
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: `${(boss.hp / 500) * 100}%`,
                background: boss.phase === 2
                  ? 'linear-gradient(90deg, #dc2626, #ef4444)'
                  : 'linear-gradient(90deg, #7c3aed, #a855f7)',
                transition: 'width 0.1s'
              }} />
            </div>
          </div>

          {/* Boss */}
          <div style={{
            position: 'absolute',
            left: boss.x - 45,
            top: 70,
            width: 90,
            height: 55,
            background: boss.phase === 2
              ? 'linear-gradient(135deg, #dc2626, #b91c1c)'
              : 'linear-gradient(135deg, #7c3aed, #6d28d9)',
            borderRadius: 15,
            boxShadow: boss.phase === 2
              ? '0 0 40px #ef4444, inset 0 0 20px rgba(255,255,255,0.2)'
              : '0 0 30px #7c3aed, inset 0 0 20px rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 15
          }}>
            {/* Eyes */}
            <div style={{
              width: 16,
              height: 16,
              background: '#ef4444',
              borderRadius: '50%',
              boxShadow: '0 0 10px #ef4444'
            }} />
            <div style={{
              width: 16,
              height: 16,
              background: '#ef4444',
              borderRadius: '50%',
              boxShadow: '0 0 10px #ef4444'
            }} />
          </div>

          {/* Player bullets */}
          {bullets.map(b => (
            <div
              key={b.id}
              style={{
                position: 'absolute',
                left: b.x - 4,
                top: b.y,
                width: 8,
                height: 20,
                background: 'linear-gradient(180deg, #60a5fa, #3b82f6)',
                borderRadius: 4,
                boxShadow: '0 0 10px #3b82f6'
              }}
            />
          ))}

          {/* Boss bullets */}
          {bossBullets.map(b => (
            <div
              key={b.id}
              style={{
                position: 'absolute',
                left: b.x - 8,
                top: b.y - 8,
                width: 16,
                height: 16,
                background: 'radial-gradient(circle, #fbbf24, #f97316)',
                borderRadius: '50%',
                boxShadow: '0 0 12px #f97316'
              }}
            />
          ))}

          {/* Player ship */}
          <div style={{
            position: 'absolute',
            left: player.x - 18,
            bottom: 40,
            width: 36,
            height: 45
          }}>
            <div style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(180deg, #22d3ee 0%, #0891b2 100%)',
              clipPath: 'polygon(50% 0%, 100% 70%, 80% 100%, 20% 100%, 0% 70%)',
              boxShadow: '0 0 15px #22d3ee'
            }} />
            <div style={{
              position: 'absolute',
              bottom: -6,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 12,
              height: 10,
              background: 'linear-gradient(180deg, #f97316, #facc15)',
              borderRadius: '0 0 50% 50%',
              boxShadow: '0 4px 8px #f97316'
            }} />
          </div>
        </>
      )}

      {/* Player defeated */}
      {player.hp <= 0 && started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 8 }}>DEFEATED!</div>
            <div style={{ fontSize: 40, fontWeight: 'bold', marginBottom: 8 }}>
              {score}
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

      {/* Boss defeated */}
      {bossDefeated && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#22c55e', marginBottom: 8 }}>BOSS DEFEATED!</div>
            <div style={{ fontSize: 40, fontWeight: 'bold', marginBottom: 8 }}>
              {score + 500}
            </div>
            <div style={{ color: '#facc15', fontSize: 14, marginBottom: 8 }}>+500 BONUS!</div>
            <div style={{ fontSize: 10, marginTop: 12, color: '#888', padding: '8px 16px', border: '1px solid #888' }}>
              TAP TO PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BossRush;
