import React, { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const ZombieRush = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 175, lane: 1 });
  const [zombies, setZombies] = useState([]);
  const [obstacles, setObstacles] = useState([]);
  const [bullets, setBullets] = useState([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [kills, setKills] = useState(0);
  const [wave, setWave] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [isShooting, setIsShooting] = useState(false);
  const frameRef = useRef();
  const shootRef = useRef();
  const lastSpawnRef = useRef(0);

  const LANES = [80, 175, 270];
  const ROAD_TOP = 100;
  const ROAD_BOTTOM = 550;

  // Zombie types
  const ZOMBIE_TYPES = [
    { type: 'normal', color: '#8B4513', hp: 1, speed: 1, points: 10 },
    { type: 'fast', color: '#DC143C', hp: 1, speed: 1.8, points: 15 },
    { type: 'tank', color: '#2F4F4F', hp: 3, speed: 0.6, points: 30 },
  ];

  const spawnZombies = useCallback(() => {
    const count = Math.min(3 + Math.floor(wave / 2), 8);
    const newZombies = [];

    for (let i = 0; i < count; i++) {
      const typeIndex = Math.random() < 0.6 ? 0 : Math.random() < 0.7 ? 1 : 2;
      const zombieType = ZOMBIE_TYPES[typeIndex];
      newZombies.push({
        id: Date.now() + i,
        x: LANES[Math.floor(Math.random() * 3)],
        y: ROAD_TOP - 50 - (i * 40),
        ...zombieType,
        currentHp: zombieType.hp,
      });
    }

    setZombies(prev => [...prev, ...newZombies]);
  }, [wave]);

  const spawnObstacle = useCallback(() => {
    const types = ['barrel', 'tire', 'motorcycle'];
    const type = types[Math.floor(Math.random() * types.length)];
    setObstacles(prev => [...prev, {
      id: Date.now(),
      x: LANES[Math.floor(Math.random() * 3)],
      y: ROAD_TOP - 60,
      type,
    }]);
  }, []);

  const handleTap = (e) => {
    if (!started) {
      setStarted(true);
      sounds.start();
      spawnZombies();
      return;
    }
    if (gameOver) {
      setStarted(true);
      setGameOver(false);
      setScore(0);
      setCombo(0);
      setKills(0);
      setWave(1);
      setZombies([]);
      setObstacles([]);
      setBullets([]);
      sounds.start();
      spawnZombies();
      return;
    }

    // Move player based on tap position
    const rect = e.currentTarget.getBoundingClientRect();
    const tapX = (e.clientX || e.touches?.[0]?.clientX) - rect.left;

    if (tapX < 120) {
      setPlayer(p => ({ ...p, lane: 0, x: LANES[0] }));
    } else if (tapX > 230) {
      setPlayer(p => ({ ...p, lane: 2, x: LANES[2] }));
    } else {
      setPlayer(p => ({ ...p, lane: 1, x: LANES[1] }));
    }
  };

  // Auto-shooting
  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    const shootInterval = setInterval(() => {
      setIsShooting(true);
      setBullets(prev => [...prev, {
        id: Date.now(),
        x: player.x,
        y: 480,
      }]);
      sounds.shoot();
      setTimeout(() => setIsShooting(false), 100);
    }, 200);

    return () => clearInterval(shootInterval);
  }, [isActive, started, gameOver, player.x]);

  // Main game loop
  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    const loop = () => {
      // Move bullets
      setBullets(prev => prev.map(b => ({ ...b, y: b.y - 15 })).filter(b => b.y > ROAD_TOP - 50));

      // Move zombies
      setZombies(prev => {
        let newZombies = prev.map(z => ({
          ...z,
          y: z.y + (2 + wave * 0.2) * z.speed,
        }));

        // Check bullet collisions
        setBullets(bullets => {
          const newBullets = [...bullets];
          newZombies = newZombies.map(z => {
            const hitIndex = newBullets.findIndex(b =>
              Math.abs(b.x - z.x) < 30 && Math.abs(b.y - z.y) < 30
            );
            if (hitIndex !== -1) {
              newBullets.splice(hitIndex, 1);
              const newHp = z.currentHp - 1;
              if (newHp <= 0) {
                setScore(s => s + z.points * (1 + Math.floor(combo / 5)));
                setKills(k => k + 1);
                setCombo(c => c + 1);
                sounds.hit();
                return null;
              }
              return { ...z, currentHp: newHp };
            }
            return z;
          }).filter(Boolean);
          return newBullets;
        });

        // Check if zombies reached player
        const reached = newZombies.some(z => z.y > 500);
        if (reached) {
          setGameOver(true);
          sounds.gameOver();
        }

        return newZombies;
      });

      // Move obstacles
      setObstacles(prev => prev.map(o => ({
        ...o,
        y: o.y + 3,
      })).filter(o => o.y < ROAD_BOTTOM + 50));

      // Spawn new zombies
      if (Date.now() - lastSpawnRef.current > 3000) {
        lastSpawnRef.current = Date.now();
        spawnZombies();
        if (Math.random() > 0.5) spawnObstacle();
        setWave(w => w + 1);
      }

      // Decay combo
      if (combo > 0) {
        setCombo(c => Math.max(0, c - 0.02));
      }

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, started, gameOver, wave, combo, spawnZombies, spawnObstacle]);

  // Render zombie with modern style
  const renderZombie = (z) => (
    <div key={z.id} style={{
      position: 'absolute',
      left: z.x - 18,
      top: z.y - 25,
      width: 36,
      height: 50,
      transform: 'perspective(100px) rotateX(10deg)',
    }}>
      {/* Shadow */}
      <div style={{
        position: 'absolute',
        bottom: -10,
        left: 5,
        width: 26,
        height: 12,
        background: 'rgba(0,0,0,0.3)',
        borderRadius: '50%',
        filter: 'blur(3px)',
      }} />
      {/* Body */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 6,
        width: 24,
        height: 30,
        background: `linear-gradient(180deg, ${z.color}, ${z.color}88)`,
        borderRadius: '4px 4px 8px 8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
      }} />
      {/* Head with helmet */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 8,
        width: 20,
        height: 22,
        background: 'linear-gradient(180deg, #CD5C5C, #8B0000)',
        borderRadius: '50% 50% 40% 40%',
        boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
      }}>
        {/* Eyes */}
        <div style={{
          position: 'absolute',
          top: 10,
          left: 3,
          width: 5,
          height: 5,
          background: '#fff',
          borderRadius: '50%',
        }} />
        <div style={{
          position: 'absolute',
          top: 10,
          right: 3,
          width: 5,
          height: 5,
          background: '#fff',
          borderRadius: '50%',
        }} />
      </div>
      {/* HP bar for tanks */}
      {z.hp > 1 && (
        <div style={{
          position: 'absolute',
          top: -8,
          left: 0,
          width: 36,
          height: 4,
          background: '#333',
          borderRadius: 2,
        }}>
          <div style={{
            width: `${(z.currentHp / z.hp) * 100}%`,
            height: '100%',
            background: '#22c55e',
            borderRadius: 2,
          }} />
        </div>
      )}
    </div>
  );

  // Render obstacle
  const renderObstacle = (o) => {
    if (o.type === 'barrel') {
      return (
        <div key={o.id} style={{
          position: 'absolute',
          left: o.x - 20,
          top: o.y - 25,
          width: 40,
          height: 50,
        }}>
          <div style={{
            width: 40,
            height: 45,
            background: 'linear-gradient(90deg, #8B4513, #D2691E, #8B4513)',
            borderRadius: '4px',
            boxShadow: '0 4px 8px rgba(0,0,0,0.4)',
            border: '2px solid #654321',
          }}>
            <div style={{
              position: 'absolute',
              top: 5,
              left: 5,
              right: 5,
              height: 3,
              background: '#654321',
            }} />
            <div style={{
              position: 'absolute',
              top: 20,
              left: 5,
              right: 5,
              height: 3,
              background: '#654321',
            }} />
            <div style={{
              position: 'absolute',
              top: 35,
              left: 5,
              right: 5,
              height: 3,
              background: '#654321',
            }} />
          </div>
        </div>
      );
    }
    if (o.type === 'tire') {
      return (
        <div key={o.id} style={{
          position: 'absolute',
          left: o.x - 18,
          top: o.y - 18,
          width: 36,
          height: 36,
          background: 'radial-gradient(circle, #333 40%, #1a1a1a 60%, #333 80%)',
          borderRadius: '50%',
          boxShadow: '0 4px 8px rgba(0,0,0,0.5)',
          border: '3px solid #444',
        }} />
      );
    }
    // motorcycle
    return (
      <div key={o.id} style={{
        position: 'absolute',
        left: o.x - 25,
        top: o.y - 20,
        width: 50,
        height: 40,
      }}>
        {/* Wheels */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: 16,
          height: 16,
          background: '#333',
          borderRadius: '50%',
          border: '2px solid #555',
        }} />
        <div style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: 16,
          height: 16,
          background: '#333',
          borderRadius: '50%',
          border: '2px solid #555',
        }} />
        {/* Body */}
        <div style={{
          position: 'absolute',
          bottom: 8,
          left: 8,
          width: 34,
          height: 20,
          background: 'linear-gradient(180deg, #3498db, #2980b9)',
          borderRadius: '4px 8px 4px 4px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
        }} />
      </div>
    );
  };

  return (
    <div
      className="game-container"
      onClick={handleTap}
      onTouchStart={handleTap}
      style={{
        background: 'linear-gradient(180deg, #87CEEB 0%, #E0C68C 30%, #C4A86B 100%)',
        overflow: 'hidden',
        touchAction: 'manipulation',
      }}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 22, color: '#ef4444', marginBottom: 20, textShadow: '2px 2px 4px #000' }}>
              ZOMBIE RUSH
            </div>
            <div style={{ fontSize: 40, marginBottom: 16 }}>
              <span style={{ filter: 'drop-shadow(2px 2px 4px #000)' }}>&#129503;&#128299;</span>
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>
              TAP LEFT/RIGHT TO MOVE
            </div>
            <div style={{ fontSize: 10, color: '#22c55e', marginBottom: 16 }}>
              AUTO-SHOOT THE ZOMBIES!
            </div>
            <div onClick={handleTap}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Road */}
          <div style={{
            position: 'absolute',
            top: ROAD_TOP,
            left: 30,
            width: 290,
            height: ROAD_BOTTOM - ROAD_TOP,
            background: 'linear-gradient(90deg, #666 0%, #888 5%, #777 50%, #888 95%, #666 100%)',
            boxShadow: 'inset 0 0 20px rgba(0,0,0,0.3)',
          }}>
            {/* Road markings */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
              <div key={i} style={{
                position: 'absolute',
                top: 20 + i * 60,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 8,
                height: 40,
                background: '#fff',
                opacity: 0.8,
              }} />
            ))}
            {/* Side barriers */}
            <div style={{
              position: 'absolute',
              left: -15,
              top: 0,
              bottom: 0,
              width: 15,
              background: 'repeating-linear-gradient(0deg, #dc2626, #dc2626 20px, #fff 20px, #fff 40px)',
            }} />
            <div style={{
              position: 'absolute',
              right: -15,
              top: 0,
              bottom: 0,
              width: 15,
              background: 'repeating-linear-gradient(0deg, #dc2626, #dc2626 20px, #fff 20px, #fff 40px)',
            }} />
          </div>

          {/* Obstacles */}
          {obstacles.map(renderObstacle)}

          {/* Zombies */}
          {zombies.map(renderZombie)}

          {/* Bullets */}
          {bullets.map(b => (
            <div key={b.id} style={{
              position: 'absolute',
              left: b.x - 3,
              top: b.y - 15,
              width: 6,
              height: 30,
              background: 'linear-gradient(180deg, #fff, #60a5fa, #3b82f6)',
              borderRadius: 3,
              boxShadow: '0 0 10px #60a5fa, 0 0 20px #3b82f6',
            }} />
          ))}

          {/* Player */}
          <div style={{
            position: 'absolute',
            left: player.x - 22,
            top: 500,
            width: 44,
            height: 60,
            transition: 'left 0.15s ease-out',
          }}>
            {/* Shadow */}
            <div style={{
              position: 'absolute',
              bottom: -5,
              left: 5,
              width: 34,
              height: 12,
              background: 'rgba(0,0,0,0.3)',
              borderRadius: '50%',
              filter: 'blur(3px)',
            }} />
            {/* Body */}
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 8,
              width: 28,
              height: 35,
              background: 'linear-gradient(180deg, #1e40af, #1e3a8a)',
              borderRadius: '4px 4px 8px 8px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
            }} />
            {/* Head with helmet */}
            <div style={{
              position: 'absolute',
              top: 5,
              left: 10,
              width: 24,
              height: 26,
              background: 'linear-gradient(180deg, #3b82f6, #2563eb)',
              borderRadius: '50% 50% 40% 40%',
              boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
            }}>
              {/* Visor */}
              <div style={{
                position: 'absolute',
                top: 12,
                left: 3,
                width: 18,
                height: 8,
                background: 'linear-gradient(180deg, #0ea5e9, #0284c7)',
                borderRadius: '2px',
              }} />
            </div>
            {/* Muzzle flash when shooting */}
            {isShooting && (
              <div style={{
                position: 'absolute',
                top: 15,
                left: 17,
                width: 10,
                height: 10,
                background: 'radial-gradient(circle, #fff, #fbbf24)',
                borderRadius: '50%',
                boxShadow: '0 0 15px #fbbf24',
              }} />
            )}
          </div>

          {/* HUD */}
          <div style={{
            position: 'absolute',
            top: 10,
            left: 10,
            right: 10,
            display: 'flex',
            justifyContent: 'space-between',
          }}>
            <div style={{
              background: 'linear-gradient(180deg, #1e40af, #1e3a8a)',
              padding: '8px 16px',
              borderRadius: 12,
              color: '#fff',
              fontSize: 18,
              fontWeight: 'bold',
              boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
              border: '2px solid #3b82f6',
            }}>
              {score}
            </div>
            <div style={{
              background: 'linear-gradient(180deg, #dc2626, #b91c1c)',
              padding: '8px 16px',
              borderRadius: 12,
              color: '#fff',
              fontSize: 14,
              boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
              border: '2px solid #ef4444',
            }}>
              {kills} <span style={{ fontSize: 16 }}>&#128128;</span>
            </div>
          </div>

          {/* Combo indicator */}
          {combo >= 3 && (
            <div style={{
              position: 'absolute',
              top: 60,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'linear-gradient(180deg, #fbbf24, #f59e0b)',
              padding: '6px 14px',
              borderRadius: 20,
              color: '#fff',
              fontSize: 16,
              fontWeight: 'bold',
              boxShadow: '0 0 20px #fbbf24',
              border: '2px solid #fff',
            }}>
              {Math.floor(combo)}x COMBO!
            </div>
          )}

          {/* Wave indicator */}
          <div style={{
            position: 'absolute',
            top: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            color: 'rgba(255,255,255,0.6)',
            fontSize: 10,
          }}>
            WAVE {wave}
          </div>
        </>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 26, color: '#ef4444', marginBottom: 12, textShadow: '2px 2px 4px #000' }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>
              Score: {score}
            </div>
            <div style={{ fontSize: 14, color: '#888', marginBottom: 8 }}>
              Zombies Killed: {kills}
            </div>
            <div style={{ fontSize: 12, color: '#666', marginBottom: 16 }}>
              Wave Reached: {wave}
            </div>
            <div onClick={handleTap}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZombieRush;
