import React, { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const FRUITS = [
  { size: 20, color: '#ef4444', emoji: '🍒', points: 1 },
  { size: 28, color: '#f97316', emoji: '🍊', points: 2 },
  { size: 36, color: '#eab308', emoji: '🍋', points: 4 },
  { size: 44, color: '#22c55e', emoji: '🍏', points: 8 },
  { size: 52, color: '#a855f7', emoji: '🍇', points: 16 },
  { size: 60, color: '#ec4899', emoji: '🍑', points: 32 },
  { size: 70, color: '#14b8a6', emoji: '🍈', points: 64 },
  { size: 80, color: '#f43f5e', emoji: '🍉', points: 128 },
];

const FruitMerge = ({ isActive }) => {
  const [fruits, setFruits] = useState([]);
  const [nextFruit, setNextFruit] = useState(0);
  const [dropX, setDropX] = useState(175);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const frameRef = useRef();
  const containerRef = useRef();

  const GRAVITY = 0.3;
  const FRICTION = 0.8;
  const BOUNCE = 0.5;

  const drop = useCallback(() => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (gameOver) {
      setFruits([]);
      setScore(0);
      setNextFruit(0);
      setGameOver(false);
      sounds.start();
      return;
    }

    const fruit = FRUITS[nextFruit];
    setFruits(f => [...f, {
      x: dropX,
      y: 50,
      vx: 0,
      vy: 0,
      type: nextFruit,
      id: Date.now()
    }]);
    setNextFruit(Math.floor(Math.random() * 3)); // Only drop small fruits
    sounds.drop();
  }, [started, gameOver, dropX, nextFruit]);

  const handleMove = (e) => {
    if (!containerRef.current || gameOver) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.touches?.[0]?.clientX || e.clientX) - rect.left;
    setDropX(Math.max(30, Math.min(320, x)));
  };

  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    const loop = () => {
      setFruits(prevFruits => {
        let newFruits = prevFruits.map(f => {
          const fruit = FRUITS[f.type];
          let { x, y, vx, vy } = f;

          // Apply gravity
          vy += GRAVITY;

          // Apply velocity
          x += vx;
          y += vy;

          // Wall collision
          const r = fruit.size / 2;
          if (x - r < 0) { x = r; vx = -vx * BOUNCE; }
          if (x + r > 350) { x = 350 - r; vx = -vx * BOUNCE; }

          // Floor collision
          if (y + r > 480) {
            y = 480 - r;
            vy = -vy * BOUNCE;
            vx *= FRICTION;
            if (Math.abs(vy) < 1) vy = 0;
          }

          return { ...f, x, y, vx, vy };
        });

        // Check for merges
        const toRemove = new Set();
        const toAdd = [];

        for (let i = 0; i < newFruits.length; i++) {
          if (toRemove.has(i)) continue;
          for (let j = i + 1; j < newFruits.length; j++) {
            if (toRemove.has(j)) continue;

            const a = newFruits[i];
            const b = newFruits[j];

            if (a.type !== b.type) continue;

            const fa = FRUITS[a.type];
            const dist = Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

            if (dist < fa.size) {
              toRemove.add(i);
              toRemove.add(j);

              if (a.type < FRUITS.length - 1) {
                toAdd.push({
                  x: (a.x + b.x) / 2,
                  y: (a.y + b.y) / 2,
                  vx: (a.vx + b.vx) / 2,
                  vy: Math.min(a.vy, b.vy) - 2,
                  type: a.type + 1,
                  id: Date.now() + Math.random()
                });
                setScore(s => s + FRUITS[a.type + 1].points);
                sounds.collect();
              } else {
                setScore(s => s + 500);
                sounds.victory();
              }
              break;
            }
          }
        }

        // Fruit collision (push apart)
        for (let i = 0; i < newFruits.length; i++) {
          for (let j = i + 1; j < newFruits.length; j++) {
            const a = newFruits[i];
            const b = newFruits[j];
            const fa = FRUITS[a.type];
            const fb = FRUITS[b.type];
            const minDist = (fa.size + fb.size) / 2;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < minDist && dist > 0) {
              const overlap = minDist - dist;
              const nx = dx / dist;
              const ny = dy / dist;
              const push = overlap / 2;

              newFruits[i] = { ...a, x: a.x - nx * push, y: a.y - ny * push };
              newFruits[j] = { ...b, x: b.x + nx * push, y: b.y + ny * push };
            }
          }
        }

        // Apply removals and additions
        newFruits = newFruits.filter((_, i) => !toRemove.has(i));
        newFruits.push(...toAdd);

        // Check game over (fruit above line)
        for (const f of newFruits) {
          if (f.y < 80 && Math.abs(f.vy) < 0.5) {
            setGameOver(true);
            sounds.gameOver();
            break;
          }
        }

        return newFruits;
      });

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, started, gameOver]);

  return (
    <div
      ref={containerRef}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 100%)',
        overflow: 'hidden'
      }}
      onTouchMove={handleMove}
      onMouseMove={handleMove}
      onClick={drop}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#f59e0b', marginBottom: 20 }}>FRUIT MERGE</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, fontSize: 24 }}>
              🍒 + 🍒 = 🍊
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 16 }}>
              DROP FRUITS - MERGE SAME TYPES!
            </div>
            <div onClick={drop}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Danger line */}
          <div style={{
            position: 'absolute',
            top: 80,
            left: 0,
            right: 0,
            height: 2,
            background: 'rgba(239,68,68,0.5)',
            borderBottom: '1px dashed #ef4444'
          }} />

          {/* Drop preview */}
          <div style={{
            position: 'absolute',
            left: dropX - FRUITS[nextFruit].size / 2,
            top: 20,
            width: FRUITS[nextFruit].size,
            height: FRUITS[nextFruit].size,
            borderRadius: '50%',
            background: `radial-gradient(circle at 30% 30%, ${FRUITS[nextFruit].color}88, ${FRUITS[nextFruit].color})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: FRUITS[nextFruit].size * 0.5,
            opacity: 0.8
          }}>
            {FRUITS[nextFruit].emoji}
          </div>

          {/* Drop line */}
          <div style={{
            position: 'absolute',
            left: dropX,
            top: 50,
            width: 1,
            height: 430,
            background: 'rgba(0,0,0,0.1)',
            borderLeft: '1px dashed rgba(0,0,0,0.2)'
          }} />

          {/* Fruits */}
          {fruits.map(f => {
            const fruit = FRUITS[f.type];
            return (
              <div key={f.id} style={{
                position: 'absolute',
                left: f.x - fruit.size / 2,
                top: f.y - fruit.size / 2,
                width: fruit.size,
                height: fruit.size,
                borderRadius: '50%',
                background: `radial-gradient(circle at 30% 30%, white, ${fruit.color})`,
                boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: fruit.size * 0.5
              }}>
                {fruit.emoji}
              </div>
            );
          })}

          {/* Score */}
          <div style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: 'rgba(0,0,0,0.7)',
            color: 'white',
            padding: '4px 12px',
            borderRadius: 12,
            fontSize: 14,
            fontWeight: 'bold'
          }}>
            {score}
          </div>
        </>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 12 }}>GAME OVER</div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 16 }}>Score: {score}</div>
            <div onClick={drop}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FruitMerge;
