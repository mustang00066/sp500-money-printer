import React, { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const Jumpman = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 50, y: 400, vy: 0, jumping: false, facingRight: true });
  const [platforms, setPlatforms] = useState([]);
  const [coins, setCoins] = useState([]);
  const [enemies, setEnemies] = useState([]);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [cameraY, setCameraY] = useState(0);
  const frameRef = useRef();

  const generateLevel = useCallback((lvl) => {
    const plats = [{ x: 0, y: 450, w: 350, type: 'ground' }];
    const cns = [];
    const ens = [];

    let y = 380;
    for (let i = 0; i < 8 + lvl * 2; i++) {
      const x = Math.random() * 250 + 20;
      const w = 60 + Math.random() * 40;
      plats.push({ x, y, w, type: 'platform' });

      if (Math.random() > 0.3) {
        cns.push({ x: x + w / 2 - 10, y: y - 25, collected: false });
      }

      if (i > 2 && Math.random() > 0.6) {
        ens.push({ x: x + 10, y: y - 20, dir: 1, w: w - 20 });
      }

      y -= 70 + Math.random() * 30;
    }

    // Goal at top
    plats.push({ x: 120, y: y, w: 80, type: 'goal' });

    return { platforms: plats, coins: cns, enemies: ens };
  }, []);

  const resetLevel = useCallback(() => {
    const { platforms, coins, enemies } = generateLevel(level);
    setPlatforms(platforms);
    setCoins(coins);
    setEnemies(enemies);
    setPlayer({ x: 50, y: 400, vy: 0, jumping: false, facingRight: true });
    setCameraY(0);
  }, [level, generateLevel]);

  useEffect(() => {
    if (started && !gameOver) resetLevel();
  }, [started, level, gameOver, resetLevel]);

  const jump = () => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (gameOver) {
      setScore(0);
      setLevel(1);
      setLives(3);
      setGameOver(false);
      resetLevel();
      sounds.start();
      return;
    }

    if (!player.jumping) {
      setPlayer(p => ({ ...p, vy: -12, jumping: true }));
      sounds.jump();
    }
  };

  const movePlayer = (dir) => {
    if (!started || gameOver) return;
    setPlayer(p => ({
      ...p,
      x: Math.max(0, Math.min(320, p.x + dir * 5)),
      facingRight: dir > 0
    }));
  };

  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    const loop = () => {
      setPlayer(p => {
        let { x, y, vy, jumping } = p;

        // Gravity
        vy += 0.5;
        y += vy;

        // Platform collision
        let onPlatform = false;
        for (const plat of platforms) {
          if (vy >= 0 &&
              x + 20 > plat.x && x < plat.x + plat.w &&
              y + 30 >= plat.y && y + 30 <= plat.y + 15) {
            y = plat.y - 30;
            vy = 0;
            jumping = false;
            onPlatform = true;

            if (plat.type === 'goal') {
              sounds.victory();
              setLevel(l => l + 1);
              return p;
            }
          }
        }

        // Update camera
        setCameraY(Math.max(0, 250 - y));

        // Fall death
        if (y > 500 + cameraY) {
          setLives(l => {
            if (l <= 1) {
              setGameOver(true);
              sounds.gameOver();
              return 0;
            }
            sounds.hit();
            resetLevel();
            return l - 1;
          });
          return p;
        }

        return { ...p, y, vy, jumping };
      });

      // Coins
      setCoins(cns => cns.map(c => {
        if (!c.collected &&
            player.x + 20 > c.x && player.x < c.x + 20 &&
            player.y + 30 > c.y && player.y < c.y + 20) {
          sounds.collect();
          setScore(s => s + 10);
          return { ...c, collected: true };
        }
        return c;
      }));

      // Enemies
      setEnemies(ens => ens.map(e => {
        // Move enemy
        const plat = platforms.find(p => e.y + 20 >= p.y && e.y + 20 <= p.y + 10);
        if (plat) {
          let newX = e.x + e.dir * 1.5;
          if (newX <= plat.x || newX + 20 >= plat.x + plat.w) {
            return { ...e, dir: -e.dir };
          }
          return { ...e, x: newX };
        }
        return e;
      }));

      // Enemy collision
      for (const e of enemies) {
        if (player.x + 15 > e.x && player.x < e.x + 20 &&
            player.y + 25 > e.y && player.y < e.y + 20) {
          // Check if stomping
          if (player.vy > 0 && player.y + 25 < e.y + 10) {
            setEnemies(ens => ens.filter(en => en !== e));
            setPlayer(p => ({ ...p, vy: -8 }));
            setScore(s => s + 25);
            sounds.hit();
          } else {
            setLives(l => {
              if (l <= 1) {
                setGameOver(true);
                sounds.gameOver();
                return 0;
              }
              sounds.hit();
              resetLevel();
              return l - 1;
            });
          }
          break;
        }
      }

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, started, gameOver, platforms, enemies, player, cameraY, resetLevel]);

  return (
    <div className="game-container" style={{
      background: 'linear-gradient(180deg, #1e3a5f 0%, #0f172a 100%)',
      overflow: 'hidden',
      touchAction: 'none'
    }}
      onTouchStart={(e) => {
        const x = e.touches[0].clientX;
        const w = window.innerWidth;
        if (x < w * 0.3) movePlayer(-1);
        else if (x > w * 0.7) movePlayer(1);
        else jump();
      }}
      onTouchMove={(e) => {
        const x = e.touches[0].clientX;
        const w = window.innerWidth;
        if (x < w * 0.3) movePlayer(-1);
        else if (x > w * 0.7) movePlayer(1);
      }}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#f59e0b', marginBottom: 20 }}>JUMPMAN</div>
            <div style={{
              width: 30,
              height: 30,
              background: '#ef4444',
              borderRadius: 4,
              margin: '0 auto 16px'
            }} />
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>
              LEFT/RIGHT TO MOVE, CENTER TO JUMP
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 16 }}>
              COLLECT COINS, STOMP ENEMIES, REACH TOP!
            </div>
            <div onClick={jump}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <div style={{ transform: `translateY(${cameraY}px)` }}>
          {/* Platforms */}
          {platforms.map((p, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              width: p.w,
              height: 15,
              background: p.type === 'goal'
                ? 'linear-gradient(#fbbf24, #f59e0b)'
                : p.type === 'ground'
                  ? 'linear-gradient(#16a34a, #15803d)'
                  : 'linear-gradient(#78350f, #451a03)',
              borderRadius: 4,
              boxShadow: '0 4px 8px rgba(0,0,0,0.3)'
            }}>
              {p.type === 'goal' && (
                <div style={{
                  position: 'absolute',
                  top: -30,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  fontSize: 24
                }}>🏁</div>
              )}
            </div>
          ))}

          {/* Coins */}
          {coins.filter(c => !c.collected).map((c, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: c.x,
              top: c.y,
              width: 20,
              height: 20,
              background: 'radial-gradient(circle at 30% 30%, #fde047, #f59e0b)',
              borderRadius: '50%',
              boxShadow: '0 0 10px #fbbf24'
            }} />
          ))}

          {/* Enemies */}
          {enemies.map((e, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: e.x,
              top: e.y,
              width: 20,
              height: 20,
              background: 'linear-gradient(#a855f7, #7c3aed)',
              borderRadius: 4,
              boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
            }}>
              <div style={{
                position: 'absolute',
                top: 4,
                left: e.dir > 0 ? 12 : 4,
                width: 4,
                height: 4,
                background: 'white',
                borderRadius: '50%'
              }} />
            </div>
          ))}

          {/* Player */}
          <div style={{
            position: 'absolute',
            left: player.x,
            top: player.y,
            width: 24,
            height: 30,
            background: 'linear-gradient(#ef4444, #dc2626)',
            borderRadius: '8px 8px 4px 4px',
            transform: player.facingRight ? 'scaleX(1)' : 'scaleX(-1)',
            boxShadow: '0 4px 8px rgba(0,0,0,0.3)'
          }}>
            {/* Face */}
            <div style={{
              position: 'absolute',
              top: 6,
              right: 4,
              width: 6,
              height: 6,
              background: '#fef3c7',
              borderRadius: '50%'
            }} />
          </div>
        </div>
      )}

      {/* HUD */}
      {started && !gameOver && (
        <div style={{
          position: 'absolute',
          top: 10,
          left: 10,
          right: 10,
          display: 'flex',
          justifyContent: 'space-between',
          color: 'white',
          fontSize: 12,
          zIndex: 100
        }}>
          <span>Score: {score}</span>
          <span>Level: {level}</span>
          <span>Lives: {'❤️'.repeat(lives)}</span>
        </div>
      )}

      {/* Controls hint */}
      {started && !gameOver && (
        <div style={{
          position: 'absolute',
          bottom: 60,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'space-between',
          padding: '0 20px',
          color: 'rgba(255,255,255,0.3)',
          fontSize: 10
        }}>
          <span>← LEFT</span>
          <span>JUMP ↑</span>
          <span>RIGHT →</span>
        </div>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 12 }}>GAME OVER</div>
            <div style={{ fontSize: 16, color: '#fbbf24', marginBottom: 8 }}>Score: {score}</div>
            <div style={{ fontSize: 14, color: '#888', marginBottom: 16 }}>Level: {level}</div>
            <div onClick={jump}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Jumpman;
