import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const LaserDefense = ({ isActive }) => {
  const [enemies, setEnemies] = useState([]);
  const [lasers, setLasers] = useState([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [kills, setKills] = useState(0);
  const containerRef = useRef(null);
  const base = { x: 175, y: 400 };

  const resetGame = useCallback(() => {
    setEnemies([]);
    setLasers([]);
    setScore(0);
    setLives(5);
    setKills(0);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || lives <= 0 || !started) return;

    const spawn = setInterval(() => {
      const a = Math.random() * Math.PI - Math.PI;
      setEnemies(e => [...e, {
        id: Date.now() + Math.random(),
        x: 175 + Math.cos(a) * 260,
        y: 400 + Math.sin(a) * 260,
        size: 18 + Math.random() * 8
      }]);
    }, 1200 - Math.min(kills * 20, 800));

    const loop = setInterval(() => {
      setEnemies(e => e.map(en => {
        const dx = base.x - en.x;
        const dy = base.y - en.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 30) {
          setLives(l => {
            if (l <= 1) {
              setBest(b => Math.max(b, score));
              sounds.gameOver();
            } else {
              sounds.hit();
            }
            return l - 1;
          });
          return null;
        }
        const speed = 1.5 + kills * 0.02;
        return { ...en, x: en.x + dx / dist * speed, y: en.y + dy / dist * speed };
      }).filter(Boolean));

      setLasers(l => l.map(las => {
        const nx = las.x + Math.cos(las.a) * 14;
        const ny = las.y + Math.sin(las.a) * 14;

        // Check enemy hits
        let hit = false;
        setEnemies(e => e.filter(en => {
          if (Math.sqrt((en.x - nx) ** 2 + (en.y - ny) ** 2) < en.size) {
            hit = true;
            setScore(s => s + 10);
            setKills(k => k + 1);
            sounds.collect();
            return false;
          }
          return true;
        }));

        if (hit || nx < 0 || nx > 350 || ny < 0 || ny > 480) return null;
        return { ...las, x: nx, y: ny };
      }).filter(Boolean));
    }, 30);

    return () => {
      clearInterval(spawn);
      clearInterval(loop);
    };
  }, [isActive, lives, started, score, kills]);

  const shoot = (e) => {
    if (!started || lives <= 0) {
      resetGame();
      return;
    }
    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.touches?.[0]?.clientX || e.clientX;
    const clientY = e.touches?.[0]?.clientY || e.clientY;
    const a = Math.atan2(clientY - rect.top - base.y, clientX - rect.left - base.x);
    setLasers(l => [...l, { id: Date.now(), x: base.x, y: base.y, a }]);
    sounds.tap();
  };

  // Enemy pixel sprite
  const enemySprite = [
    '.1111.',
    '111111',
    '1.11.1',
    '111111',
    '.1111.',
    '1....1'
  ];

  // Base pixel sprite
  const baseSprite = [
    '..11..',
    '.1111.',
    '111111',
    '111111',
    '.1111.',
    '..11..'
  ];

  return (
    <div
      ref={containerRef}
      onClick={shoot}
      onTouchStart={shoot}
      className="game-container"
      style={{ background: '#030712', cursor: 'crosshair' }}
    >
      {/* Stats */}
      <div style={{
        position: 'absolute',
        top: 12,
        left: 12,
        color: 'white',
        fontWeight: 'bold',
        background: 'rgba(0,0,0,0.5)',
        padding: '4px 12px',
        borderRadius: 4
      }}>
        SCORE: {score}
      </div>
      <div style={{
        position: 'absolute',
        top: 12,
        right: 12,
        display: 'flex',
        gap: 4
      }}>
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            style={{
              width: 12,
              height: 12,
              background: i < lives ? '#ef4444' : '#374151',
              borderRadius: 2
            }}
          />
        ))}
      </div>

      {/* Kills counter */}
      <div style={{
        position: 'absolute',
        top: 40,
        left: 12,
        color: '#4ade80',
        fontSize: 12,
        background: 'rgba(0,0,0,0.5)',
        padding: '2px 8px',
        borderRadius: 4
      }}>
        KILLS: {kills}
      </div>

      {/* Enemies */}
      {enemies.map(e => (
        <div
          key={e.id}
          style={{
            position: 'absolute',
            left: e.x - e.size / 2,
            top: e.y - e.size / 2,
            width: e.size,
            height: e.size
          }}
        >
          {enemySprite.map((row, y) => row.split('').map((c, x) => c === '1' && (
            <div key={`${x}-${y}`} style={{
              position: 'absolute',
              left: (x / 6) * e.size,
              top: (y / 6) * e.size,
              width: e.size / 6,
              height: e.size / 6,
              background: '#ef4444'
            }} />
          )))}
        </div>
      ))}

      {/* Lasers */}
      {lasers.map(l => (
        <div
          key={l.id}
          style={{
            position: 'absolute',
            left: l.x - 8,
            top: l.y - 2,
            width: 16,
            height: 4,
            background: '#4ade80',
            boxShadow: '0 0 8px #4ade80',
            transform: `rotate(${l.a}rad)`
          }}
        />
      ))}

      {/* Base */}
      <div style={{
        position: 'absolute',
        left: base.x - 24,
        top: base.y - 24,
        width: 48,
        height: 48
      }}>
        {baseSprite.map((row, y) => row.split('').map((c, x) => c === '1' && (
          <div key={`${x}-${y}`} style={{
            position: 'absolute',
            left: x * 8,
            top: y * 8,
            width: 8,
            height: 8,
            background: '#2563eb'
          }} />
        )))}
      </div>

      {/* Start overlay */}
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#4ade80', marginBottom: 20 }}>LASER DEFENSE</div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              marginBottom: 20
            }}>
              <div style={{
                width: 20,
                height: 20,
                background: '#ef4444',
                borderRadius: 4
              }} />
              <div style={{
                width: 40,
                height: 4,
                background: '#4ade80',
                boxShadow: '0 0 8px #4ade80'
              }} />
              <div style={{
                width: 32,
                height: 32,
                background: '#2563eb',
                borderRadius: '50%'
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              TAP TO SHOOT ENEMIES!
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

      {/* Game over overlay */}
      {lives <= 0 && started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#ef4444', marginBottom: 8 }}>BASE DESTROYED!</div>
            <div style={{ fontSize: 32, fontWeight: 'bold', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            <div style={{ fontSize: 14, color: '#4ade80', marginBottom: 8 }}>
              KILLS: {kills}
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

export default LaserDefense;
