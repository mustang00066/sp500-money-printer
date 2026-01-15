import React, { useState, useEffect, useRef } from 'react';
import { sounds } from '../audio';

const KnifeHit = ({ isActive }) => {
  const [rotation, setRotation] = useState(0);
  const [knives, setKnives] = useState([]);
  const [stuckKnives, setStuckKnives] = useState([]);
  const [throwing, setThrowing] = useState(null);
  const [knifeCount, setKnifeCount] = useState(5);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [apples, setApples] = useState([]);
  const frameRef = useRef();

  const TARGET_RADIUS = 80;
  const TARGET_CENTER_Y = 180;
  const KNIFE_START_Y = 450;

  // Initialize level
  useEffect(() => {
    if (started && !gameOver) {
      // Reset for new level
      setStuckKnives([]);
      setKnifeCount(5 + Math.floor(level / 2));
      // Add some pre-placed knives as obstacles
      const preKnives = [];
      for (let i = 0; i < Math.min(level - 1, 4); i++) {
        preKnives.push({
          angle: (360 / (level)) * i,
          id: `pre-${i}`
        });
      }
      setStuckKnives(preKnives);
      // Add apples
      const newApples = [];
      if (Math.random() > 0.5) {
        newApples.push({
          angle: Math.random() * 360,
          id: Date.now()
        });
      }
      setApples(newApples);
    }
  }, [started, level, gameOver]);

  // Rotation animation
  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    const speed = 1 + level * 0.3;
    const loop = () => {
      setRotation(r => (r + speed) % 360);
      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, started, gameOver, level]);

  // Knife throwing animation
  useEffect(() => {
    if (!throwing) return;

    const knifeY = throwing.y;
    if (knifeY > TARGET_CENTER_Y + TARGET_RADIUS + 30) {
      // Still flying
      setThrowing(t => ({ ...t, y: t.y - 20 }));
    } else {
      // Check collision with other knives
      const hitAngle = rotation;
      const collision = stuckKnives.some(k => {
        const angleDiff = Math.abs(((k.angle - hitAngle + 180) % 360) - 180);
        return angleDiff < 15;
      });

      if (collision) {
        setGameOver(true);
        sounds.gameOver();
      } else {
        // Stick the knife
        setStuckKnives(sk => [...sk, { angle: hitAngle, id: Date.now() }]);
        sounds.hit();
        setScore(s => s + 10);

        // Check apple collection
        setApples(apples => {
          const remaining = apples.filter(a => {
            const angleDiff = Math.abs(((a.angle - hitAngle + 180) % 360) - 180);
            if (angleDiff < 20) {
              sounds.collect();
              setScore(s => s + 50);
              return false;
            }
            return true;
          });
          return remaining;
        });

        // Check if level complete
        if (knifeCount <= 1) {
          setTimeout(() => {
            sounds.levelUp();
            setLevel(l => l + 1);
          }, 500);
        }

        setKnifeCount(k => k - 1);
      }
      setThrowing(null);
    }
  }, [throwing, rotation, stuckKnives, knifeCount]);

  const handleTap = () => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (gameOver) {
      setStarted(true);
      setGameOver(false);
      setScore(0);
      setLevel(1);
      setKnives([]);
      setStuckKnives([]);
      setThrowing(null);
      sounds.start();
      return;
    }

    if (!throwing && knifeCount > 0) {
      setThrowing({ y: KNIFE_START_Y });
      sounds.shoot();
    }
  };

  const getKnifePosition = (angle, radius) => {
    const rad = (angle - 90) * Math.PI / 180;
    return {
      x: 175 + Math.cos(rad) * radius,
      y: TARGET_CENTER_Y + Math.sin(rad) * radius
    };
  };

  return (
    <div
      className="game-container"
      onClick={handleTap}
      onTouchStart={handleTap}
      style={{
        background: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 100%)',
        overflow: 'hidden',
        touchAction: 'manipulation'
      }}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
              fontWeight: 'bold',
            }}>
              KNIFE HIT
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              marginBottom: 24
            }}>
              {/* 3D knife preview */}
              <div style={{
                width: 12,
                height: 60,
                display: 'flex',
                flexDirection: 'column',
              }}>
                <div style={{
                  width: 12,
                  height: 40,
                  background: 'linear-gradient(90deg, #f5f5f5, #9ca3af, #f5f5f5)',
                  borderRadius: '4px 4px 0 0',
                  boxShadow: 'inset -2px 0 4px rgba(0,0,0,0.2)',
                }} />
                <div style={{
                  width: 12,
                  height: 20,
                  background: 'linear-gradient(90deg, #a16207, #78350f, #a16207)',
                  borderRadius: '0 0 4px 4px',
                }} />
              </div>
              {/* 3D target preview */}
              <div style={{
                width: 60,
                height: 60,
                background: 'linear-gradient(135deg, #92400e 0%, #78350f 50%, #451a03 100%)',
                borderRadius: '50%',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.1)',
                border: '3px solid #a16207',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>
              TAP TO THROW KNIVES
            </div>
            <div style={{ fontSize: 11, color: '#fca5a5', marginBottom: 20 }}>
              DON'T HIT OTHER KNIVES!
            </div>
            <div onClick={handleTap}
              style={{
                fontSize: 14,
                color: '#22c55e',
                padding: '14px 28px',
                border: '2px solid #22c55e',
                borderRadius: 8,
                cursor: 'pointer',
                boxShadow: '0 0 20px rgba(34,197,94,0.3)',
              }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Target */}
          <div style={{
            position: 'absolute',
            left: 175 - TARGET_RADIUS,
            top: TARGET_CENTER_Y - TARGET_RADIUS,
            width: TARGET_RADIUS * 2,
            height: TARGET_RADIUS * 2,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #78350f, #451a03)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            transform: `rotate(${rotation}deg)`,
            border: '4px solid #92400e'
          }}>
            {/* Wood grain */}
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                position: 'absolute',
                left: 20 + i * 30,
                top: 10,
                bottom: 10,
                width: 2,
                background: 'rgba(0,0,0,0.2)',
                borderRadius: 1
              }} />
            ))}

            {/* Stuck knives */}
            {stuckKnives.map(k => {
              const pos = getKnifePosition(k.angle - rotation, TARGET_RADIUS + 25);
              const rad = (k.angle - rotation - 90) * Math.PI / 180;
              return (
                <div key={k.id} style={{
                  position: 'absolute',
                  left: TARGET_RADIUS - 4,
                  top: -30,
                  width: 8,
                  height: 50,
                  transform: `rotate(${k.angle - rotation}deg)`,
                  transformOrigin: 'center 80px'
                }}>
                  {/* Knife blade */}
                  <div style={{
                    width: 8,
                    height: 35,
                    background: 'linear-gradient(90deg, #e5e7eb, #9ca3af, #e5e7eb)',
                    borderRadius: '2px 2px 0 0'
                  }} />
                  {/* Knife handle */}
                  <div style={{
                    width: 8,
                    height: 15,
                    background: 'linear-gradient(90deg, #78350f, #451a03)',
                    borderRadius: '0 0 2px 2px'
                  }} />
                </div>
              );
            })}

            {/* Apples */}
            {apples.map(a => (
              <div key={a.id} style={{
                position: 'absolute',
                left: TARGET_RADIUS - 12,
                top: -35,
                width: 24,
                height: 24,
                transform: `rotate(${a.angle - rotation}deg)`,
                transformOrigin: 'center 100px',
                fontSize: 20
              }}>
                🍎
              </div>
            ))}
          </div>

          {/* Throwing knife */}
          {throwing && (
            <div style={{
              position: 'absolute',
              left: 175 - 4,
              top: throwing.y,
              width: 8,
              height: 50
            }}>
              <div style={{
                width: 8,
                height: 35,
                background: 'linear-gradient(90deg, #e5e7eb, #9ca3af, #e5e7eb)',
                borderRadius: '2px 2px 0 0'
              }} />
              <div style={{
                width: 8,
                height: 15,
                background: 'linear-gradient(90deg, #78350f, #451a03)',
                borderRadius: '0 0 2px 2px'
              }} />
            </div>
          )}

          {/* Waiting knife */}
          {!throwing && knifeCount > 0 && (
            <div style={{
              position: 'absolute',
              left: 175 - 4,
              top: KNIFE_START_Y,
              width: 8,
              height: 50
            }}>
              <div style={{
                width: 8,
                height: 35,
                background: 'linear-gradient(90deg, #e5e7eb, #9ca3af, #e5e7eb)',
                borderRadius: '2px 2px 0 0'
              }} />
              <div style={{
                width: 8,
                height: 15,
                background: 'linear-gradient(90deg, #78350f, #451a03)',
                borderRadius: '0 0 2px 2px'
              }} />
            </div>
          )}

          {/* Knife count */}
          <div style={{
            position: 'absolute',
            bottom: 100,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 8
          }}>
            {Array(knifeCount).fill(0).map((_, i) => (
              <div key={i} style={{
                width: 4,
                height: 24,
                background: 'linear-gradient(180deg, #9ca3af, #6b7280)',
                borderRadius: 2
              }} />
            ))}
          </div>

          {/* HUD */}
          <div style={{
            position: 'absolute',
            top: 10,
            left: 10,
            right: 10,
            display: 'flex',
            justifyContent: 'space-between'
          }}>
            <div style={{
              background: 'rgba(0,0,0,0.7)',
              padding: '8px 16px',
              borderRadius: 8,
              color: '#fbbf24',
              fontSize: 16,
              fontWeight: 'bold'
            }}>
              {score}
            </div>
            <div style={{
              background: 'rgba(0,0,0,0.7)',
              padding: '8px 16px',
              borderRadius: 8,
              color: '#22c55e',
              fontSize: 14
            }}>
              Level {level}
            </div>
          </div>

          {/* Tap instruction */}
          <div style={{
            position: 'absolute',
            bottom: 30,
            left: '50%',
            transform: 'translateX(-50%)',
            color: 'rgba(255,255,255,0.4)',
            fontSize: 11
          }}>
            TAP TO THROW
          </div>
        </>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 16,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
              fontWeight: 'bold',
            }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {score}
            </div>
            <div style={{
              fontSize: 16,
              color: '#22c55e',
              marginBottom: 16,
              background: 'rgba(0,0,0,0.3)',
              padding: '8px 16px',
              borderRadius: 8,
            }}>
              Level {level}
            </div>
            <div onClick={handleTap}
              style={{
                fontSize: 14,
                color: '#60a5fa',
                padding: '12px 24px',
                border: '2px solid #60a5fa',
                borderRadius: 8,
                cursor: 'pointer',
              }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KnifeHit;
