import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const ZombieHorde = ({ isActive }) => {
  const [zombies, setZombies] = useState([]);
  const [bullets, setBullets] = useState([]);
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(100);
  const [started, setStarted] = useState(false);
  const player = { x: 175, y: 440 };

  const resetGame = useCallback(() => {
    setZombies([]);
    setBullets([]);
    setScore(0);
    setHp(100);
    setStarted(true);
    sounds.start();
  }, []);

  const shoot = (e) => {
    if (!started) {
      resetGame();
      return;
    }
    if (hp <= 0) {
      resetGame();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const angle = Math.atan2(e.clientY - rect.top - player.y, e.clientX - rect.left - player.x);
    setBullets(b => [...b, { id: Date.now(), x: player.x, y: player.y, angle }]);
    sounds.shoot();
  };

  useEffect(() => {
    if (!isActive || hp <= 0 || !started) return;

    const loop = setInterval(() => {
      if (Math.random() < 0.04) {
        const side = Math.floor(Math.random() * 4);
        let x, y;
        if (side === 0) { x = Math.random() * 350; y = -20; }
        else if (side === 1) { x = 370; y = Math.random() * 480; }
        else if (side === 2) { x = Math.random() * 350; y = 500; }
        else { x = -20; y = Math.random() * 480; }
        setZombies(z => [...z, { id: Date.now(), x, y, hp: 25 }]);
      }

      setZombies(z => z.map(zom => {
        const dx = player.x - zom.x;
        const dy = player.y - zom.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 25) {
          setHp(h => {
            const newHp = h - 0.5;
            if (newHp <= 0) sounds.gameOver();
            return newHp;
          });
        }
        return { ...zom, x: zom.x + dx / dist * 1.5, y: zom.y + dy / dist * 1.5 };
      }));

      setBullets(b => b.map(bul => {
        const nx = bul.x + Math.cos(bul.angle) * 10;
        const ny = bul.y + Math.sin(bul.angle) * 10;
        if (nx < 0 || nx > 350 || ny < 0 || ny > 480) return null;

        setZombies(z => z.map(zom => {
          if (Math.sqrt((zom.x - nx) ** 2 + (zom.y - ny) ** 2) < 18) {
            bul.hit = true;
            if (zom.hp <= 10) {
              setScore(s => s + 10);
              sounds.explosion();
              return null;
            }
            sounds.hit();
            return { ...zom, hp: zom.hp - 10 };
          }
          return zom;
        }).filter(Boolean));

        return { ...bul, x: nx, y: ny };
      }).filter(b => b && !b.hit));
    }, 30);

    return () => clearInterval(loop);
  }, [isActive, hp, started]);

  // Zombie pixel sprite
  const zombieSprite = [
    '.1111.',
    '111111',
    '1.11.1',
    '111111',
    '.1111.',
    '..11..',
    '.1..1.',
    '1....1'
  ];

  return (
    <div onClick={shoot} className="game-container" style={{ background: '#111827', cursor: 'crosshair' }}>
      <div style={{ position: 'absolute', top: 8, left: 8, color: 'white', fontSize: 12 }}>SCORE: {score}</div>
      <div style={{ position: 'absolute', top: 8, right: 8, width: 80, height: 12, background: '#374151', borderRadius: 4 }}>
        <div style={{ height: '100%', width: `${Math.max(0, hp)}%`, background: hp > 30 ? '#22c55e' : '#ef4444', borderRadius: 4, transition: 'width 0.1s' }} />
      </div>

      {/* Zombies */}
      {zombies.map(z => (
        <div key={z.id} style={{ position: 'absolute', left: z.x - 12, top: z.y - 16 }}>
          {zombieSprite.map((row, y) => row.split('').map((c, x) => c === '1' && (
            <div key={`${x}-${y}`} style={{
              position: 'absolute',
              left: x * 4,
              top: y * 4,
              width: 4,
              height: 4,
              background: '#15803d'
            }} />
          )))}
        </div>
      ))}

      {/* Bullets */}
      {bullets.map(b => (
        <div key={b.id} style={{
          position: 'absolute',
          left: b.x - 4,
          top: b.y - 4,
          width: 8,
          height: 8,
          background: '#facc15',
          borderRadius: '50%',
          boxShadow: '0 0 6px #facc15'
        }} />
      ))}

      {/* Player */}
      <div style={{
        position: 'absolute',
        left: player.x - 20,
        top: player.y - 20,
        width: 40,
        height: 40,
        background: '#2563eb',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 0 15px rgba(37,99,235,0.5)'
      }}>
        <div style={{ width: 20, height: 8, background: '#1d4ed8', borderRadius: 2 }} />
      </div>

      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 18, color: '#22c55e', marginBottom: 20 }}>ZOMBIE HORDE</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {[...Array(5)].map((_, i) => (
                <div key={i} style={{ width: 20, height: 24, background: '#15803d', borderRadius: 4 }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#4F4', padding: '10px 20px', border: '2px solid #4F4' }}>
              TAP TO SHOOT
            </div>
          </div>
        </div>
      )}

      {hp <= 0 && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ color: '#ef4444', fontSize: 20 }}>YOU DIED</div>
            <div style={{ marginTop: 8 }}>SCORE: {score}</div>
            <div style={{ fontSize: 10, marginTop: 16, color: '#888', padding: '8px 16px', border: '1px solid #888' }}>
              TAP TO RETRY
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZombieHorde;
