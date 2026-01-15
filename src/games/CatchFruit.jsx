import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const CatchFruit = ({ isActive }) => {
  const [basket, setBasket] = useState({ x: 175 });
  const [fruits, setFruits] = useState([]);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState(0);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [combo, setCombo] = useState(0);
  const containerRef = useRef(null);

  // Fruit types with gradient colors
  const fruitTypes = [
    { type: 'apple', main: '#ef4444', light: '#fca5a5', dark: '#b91c1c', stem: '#78350f' },
    { type: 'orange', main: '#f97316', light: '#fdba74', dark: '#c2410c', stem: '#166534' },
    { type: 'lemon', main: '#facc15', light: '#fef08a', dark: '#ca8a04', stem: '#166534' },
    { type: 'grape', main: '#8b5cf6', light: '#c4b5fd', dark: '#6d28d9', stem: '#166534' },
    { type: 'cherry', main: '#dc2626', light: '#fca5a5', dark: '#991b1b', stem: '#166534' },
    { type: 'watermelon', main: '#22c55e', light: '#86efac', dark: '#15803d', inner: '#ef4444' },
  ];

  const resetGame = useCallback(() => {
    setBasket({ x: 175 });
    setFruits([]);
    setScore(0);
    setMissed(0);
    setStarted(true);
    setCombo(0);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || missed >= 5 || !started) return;

    const handleMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.touches?.[0]?.clientX || e.clientX;
      const relativeX = clientX - rect.left;
      setBasket({ x: Math.max(40, Math.min(310, relativeX)) });
    };

    const container = containerRef.current;
    container?.addEventListener('touchmove', handleMove, { passive: true });
    container?.addEventListener('mousemove', handleMove);

    const loop = setInterval(() => {
      // Spawn fruits
      if (Math.random() < 0.04) {
        const fruit = fruitTypes[Math.floor(Math.random() * fruitTypes.length)];
        setFruits(f => [...f, {
          id: Date.now() + Math.random(),
          x: Math.random() * 250 + 50,
          y: -30,
          rotation: Math.random() * 360,
          rotationSpeed: (Math.random() - 0.5) * 4,
          ...fruit,
          speed: 2.5 + Math.random() * 1.5 + (score / 200)
        }]);
      }

      // Move fruits
      setFruits(f => {
        const updated = [];
        let caught = false;
        let missedOne = false;

        for (const fr of f) {
          const newY = fr.y + fr.speed;
          const newRotation = fr.rotation + fr.rotationSpeed;

          // Check if caught
          if (newY > 400 && newY < 470 && Math.abs(fr.x - basket.x) < 45) {
            caught = true;
            continue;
          }

          // Check if missed
          if (newY > 520) {
            missedOne = true;
            continue;
          }

          updated.push({ ...fr, y: newY, rotation: newRotation });
        }

        if (caught) {
          setCombo(c => c + 1);
          setScore(s => s + 10 + Math.min(combo * 5, 25));
          sounds.collect();
        }

        if (missedOne) {
          setCombo(0);
          setMissed(m => {
            const newMissed = m + 1;
            if (newMissed >= 5) {
              setBest(b => Math.max(b, score));
              sounds.gameOver();
            } else {
              sounds.hit();
            }
            return newMissed;
          });
        }

        return updated;
      });
    }, 30);

    return () => {
      clearInterval(loop);
      container?.removeEventListener('touchmove', handleMove);
      container?.removeEventListener('mousemove', handleMove);
    };
  }, [isActive, missed, started, basket.x, score, combo]);

  const handleClick = () => {
    if (!started || missed >= 5) {
      resetGame();
    }
  };

  // Render realistic fruit
  const renderFruit = (f) => {
    const size = 35;

    return (
      <div key={f.id} style={{
        position: 'absolute',
        left: f.x - size / 2,
        top: f.y - size / 2,
        width: size,
        height: size,
        transform: `rotate(${f.rotation}deg)`,
      }}>
        {/* Fruit body */}
        <div style={{
          width: size,
          height: size * (f.type === 'lemon' ? 0.85 : 1),
          background: `radial-gradient(ellipse at 30% 30%, ${f.light} 0%, ${f.main} 50%, ${f.dark} 100%)`,
          borderRadius: f.type === 'lemon' ? '40% 60% 60% 40%' : '50%',
          boxShadow: `
            inset -3px -3px 8px rgba(0,0,0,0.2),
            inset 3px 3px 8px rgba(255,255,255,0.3),
            0 3px 6px rgba(0,0,0,0.3)
          `,
          position: 'relative',
        }}>
          {/* Shine */}
          <div style={{
            position: 'absolute',
            top: '15%',
            left: '20%',
            width: '25%',
            height: '30%',
            background: 'rgba(255,255,255,0.5)',
            borderRadius: '50%',
            filter: 'blur(2px)',
          }} />

          {/* Watermelon inner pattern */}
          {f.type === 'watermelon' && (
            <div style={{
              position: 'absolute',
              top: '20%',
              left: '20%',
              width: '60%',
              height: '60%',
              background: `radial-gradient(circle, ${f.inner} 60%, ${f.main} 100%)`,
              borderRadius: '50%',
            }} />
          )}
        </div>

        {/* Stem/leaf for certain fruits */}
        {(f.type === 'apple' || f.type === 'cherry') && (
          <>
            <div style={{
              position: 'absolute',
              top: -4,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 3,
              height: 8,
              background: 'linear-gradient(90deg, #78350f, #92400e)',
              borderRadius: 2,
            }} />
            <div style={{
              position: 'absolute',
              top: -2,
              left: '55%',
              width: 10,
              height: 6,
              background: 'linear-gradient(135deg, #22c55e, #15803d)',
              borderRadius: '0 80% 0 80%',
              transform: 'rotate(30deg)',
            }} />
          </>
        )}

        {/* Orange texture dots */}
        {f.type === 'orange' && (
          <>
            {[...Array(5)].map((_, i) => (
              <div key={i} style={{
                position: 'absolute',
                top: `${20 + (i % 3) * 25}%`,
                left: `${15 + (i % 2) * 40}%`,
                width: 3,
                height: 3,
                background: f.dark,
                borderRadius: '50%',
                opacity: 0.4,
              }} />
            ))}
          </>
        )}
      </div>
    );
  };

  // Render basket
  const renderBasket = () => (
    <div style={{
      position: 'absolute',
      bottom: 30,
      left: basket.x - 35,
      width: 70,
      height: 50,
      transition: 'left 0.05s ease-out',
    }}>
      {/* Basket body */}
      <div style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, #d97706, #b45309, #92400e)',
        borderRadius: '0 0 35% 35%',
        boxShadow: `
          inset 0 5px 10px rgba(255,255,255,0.2),
          inset 0 -5px 15px rgba(0,0,0,0.3),
          0 5px 15px rgba(0,0,0,0.3)
        `,
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Weave pattern */}
        {[...Array(7)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            top: 5 + i * 7,
            left: 0,
            right: 0,
            height: 2,
            background: i % 2 === 0 ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.1)',
          }} />
        ))}
        {[...Array(5)].map((_, i) => (
          <div key={`v${i}`} style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 10 + i * 14,
            width: 2,
            background: i % 2 === 0 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.05)',
          }} />
        ))}
      </div>

      {/* Basket rim */}
      <div style={{
        position: 'absolute',
        top: -5,
        left: -5,
        right: -5,
        height: 12,
        background: 'linear-gradient(180deg, #f59e0b, #d97706)',
        borderRadius: '8px 8px 0 0',
        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
      }} />

      {/* Handle */}
      <div style={{
        position: 'absolute',
        top: -25,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 50,
        height: 30,
        border: '4px solid #92400e',
        borderBottom: 'none',
        borderRadius: '50% 50% 0 0',
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.2)',
      }} />
    </div>
  );

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #87CEEB 0%, #60a5fa 30%, #3b82f6 100%)',
        overflow: 'hidden',
      }}
    >
      {/* Sun */}
      <div style={{
        position: 'absolute',
        top: 20,
        right: 30,
        width: 60,
        height: 60,
        background: 'radial-gradient(circle, #fef08a 0%, #facc15 50%, transparent 70%)',
        borderRadius: '50%',
        boxShadow: '0 0 50px #facc15',
      }} />

      {/* Clouds */}
      {[
        { x: 30, y: 50 },
        { x: 200, y: 80 },
        { x: 280, y: 30 },
      ].map((cloud, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: cloud.x,
          top: cloud.y,
        }}>
          <div style={{
            width: 60,
            height: 30,
            background: 'rgba(255,255,255,0.8)',
            borderRadius: '50%',
          }} />
          <div style={{
            position: 'absolute',
            top: -10,
            left: 10,
            width: 40,
            height: 25,
            background: 'rgba(255,255,255,0.8)',
            borderRadius: '50%',
          }} />
        </div>
      ))}

      {/* Ground/grass */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 40,
        background: 'linear-gradient(180deg, #22c55e 0%, #16a34a 50%, #15803d 100%)',
      }} />

      {/* HUD */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: 16,
        background: 'rgba(0,0,0,0.6)',
        padding: '8px 16px',
        borderRadius: 20,
        color: '#fbbf24',
        fontSize: 16,
        fontWeight: 'bold',
      }}>
        {score}
      </div>

      {/* Lives */}
      <div style={{
        position: 'absolute',
        top: 16,
        right: 16,
        display: 'flex',
        gap: 6,
        background: 'rgba(0,0,0,0.4)',
        padding: '6px 10px',
        borderRadius: 20,
      }}>
        {[...Array(5)].map((_, i) => (
          <div key={i} style={{
            width: 20,
            height: 20,
            background: i < 5 - missed
              ? 'radial-gradient(circle at 30% 30%, #fca5a5, #ef4444, #b91c1c)'
              : '#333',
            borderRadius: '50%',
            boxShadow: i < 5 - missed ? 'inset -2px -2px 4px rgba(0,0,0,0.3)' : 'none',
          }} />
        ))}
      </div>

      {/* Combo indicator */}
      {combo >= 3 && (
        <div style={{
          position: 'absolute',
          top: 60,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'linear-gradient(180deg, #fbbf24, #f59e0b)',
          padding: '4px 14px',
          borderRadius: 20,
          color: '#fff',
          fontSize: 14,
          fontWeight: 'bold',
          boxShadow: '0 0 20px rgba(251,191,36,0.5)',
        }}>
          {combo}x COMBO!
        </div>
      )}

      {/* Fruits */}
      {fruits.map(renderFruit)}

      {/* Basket */}
      {renderBasket()}

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#22c55e', marginBottom: 24 }}>
              CATCH FRUIT
            </div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, justifyContent: 'center' }}>
              {fruitTypes.slice(0, 4).map((f, i) => (
                <div key={i} style={{
                  width: 35,
                  height: 35,
                  background: `radial-gradient(ellipse at 30% 30%, ${f.light}, ${f.main}, ${f.dark})`,
                  borderRadius: '50%',
                  boxShadow: 'inset -3px -3px 6px rgba(0,0,0,0.2)',
                }} />
              ))}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              MOVE TO CATCH FALLING FRUITS!
            </div>
            <div style={{
              fontSize: 14,
              color: '#4F4',
              padding: '12px 24px',
              border: '2px solid #4F4',
              borderRadius: 8,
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

      {/* Game over overlay */}
      {missed >= 5 && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 12 }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 24, color: '#fbbf24', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            {score >= best && score > 0 && (
              <div style={{ color: '#facc15', fontSize: 14, marginBottom: 8 }}>
                NEW BEST!
              </div>
            )}
            <div style={{
              fontSize: 12,
              marginTop: 20,
              color: '#4F4',
              padding: '10px 20px',
              border: '2px solid #4F4',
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

export default CatchFruit;
