import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const ColorSwitch = ({ isActive }) => {
  const colors = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
  const colorNames = ['red', 'yellow', 'green', 'blue'];
  const [ball, setBall] = useState({ y: 350, vy: 0, color: 0 });
  const [obstacles, setObstacles] = useState([]);
  const [switchers, setSwitchers] = useState([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const frameRef = useRef();

  const resetGame = useCallback(() => {
    setBall({ y: 350, vy: 0, color: Math.floor(Math.random() * 4) });
    setObstacles([{ y: 200, rotation: 0, passed: false }]);
    setSwitchers([{ y: 280, collected: false }]);
    setScore(0);
    setGameOver(false);
    setStarted(true);
    sounds.start();
  }, []);

  const jump = (e) => {
    e?.stopPropagation?.();
    if (!started || gameOver) {
      resetGame();
      return;
    }
    setBall(b => ({ ...b, vy: -7 }));
    sounds.jump();
  };

  useEffect(() => {
    if (!isActive || gameOver || !started) return;

    const loop = () => {
      setBall(b => {
        let { y, vy, color } = b;
        vy += 0.35;
        y += vy;

        if (y > 480 || y < 20) {
          setGameOver(true);
          setBest(best => Math.max(best, score));
          sounds.gameOver();
          return b;
        }

        switchers.forEach(s => {
          if (!s.collected && Math.abs(y - s.y) < 20) {
            s.collected = true;
            color = (color + 1 + Math.floor(Math.random() * 3)) % 4;
            sounds.powerUp();
          }
        });

        return { y, vy, color };
      });

      setObstacles(obs => {
        return obs.map(o => {
          const newRot = o.rotation + 1.5;

          if (Math.abs(ball.y - o.y) < 55 && Math.abs(ball.y - o.y) > 35) {
            const relativeY = ball.y - o.y;
            const angle = ((newRot + 45) % 360 + 360) % 360;

            let segment;
            if (relativeY < -20) {
              segment = Math.floor(((angle + 90) % 360) / 90);
            } else {
              segment = Math.floor(((angle + 270) % 360) / 90);
            }

            if (segment !== ball.color) {
              setGameOver(true);
              setBest(best => Math.max(best, score));
              sounds.gameOver();
            }
          }

          if (ball.y < o.y - 60 && !o.passed) {
            o.passed = true;
            setScore(s => s + 1);
            sounds.collect();
          }

          return { ...o, rotation: newRot };
        });
      });

      if (ball.y < 200) {
        const diff = 200 - ball.y;
        setBall(b => ({ ...b, y: 200 }));
        setObstacles(obs => {
          let newObs = obs.map(o => ({ ...o, y: o.y + diff })).filter(o => o.y < 550);
          if (newObs.length === 0 || newObs[newObs.length - 1].y > 100) {
            newObs.push({ y: -100, rotation: 0, passed: false });
          }
          return newObs;
        });
        setSwitchers(sw => {
          let newSw = sw.map(s => ({ ...s, y: s.y + diff })).filter(s => s.y < 550 && !s.collected);
          if (Math.random() < 0.3 && (newSw.length === 0 || newSw[newSw.length - 1].y > 50)) {
            newSw.push({ y: -50, collected: false });
          }
          return newSw;
        });
      }

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, gameOver, started, ball.y, ball.color, score, switchers]);

  const handleClick = () => {
    if (!started || gameOver) {
      resetGame();
    } else {
      jump();
    }
  };

  // Render rotating obstacle with 3D effect
  const renderObstacle = (o, i) => (
    <div
      key={i}
      style={{
        position: 'absolute',
        left: '50%',
        top: o.y,
        transform: `translate(-50%, -50%) rotate(${o.rotation}deg)`,
        width: 130,
        height: 130,
      }}
    >
      {colors.map((c, j) => (
        <div
          key={j}
          style={{
            position: 'absolute',
            width: 65,
            height: 65,
            border: `12px solid ${c}`,
            borderRadius: '50%',
            borderTopColor: 'transparent',
            borderRightColor: 'transparent',
            transform: `rotate(${j * 90}deg)`,
            transformOrigin: '65px 65px',
            boxShadow: `0 0 10px ${c}40`,
          }}
        />
      ))}
    </div>
  );

  // Render color switcher with 3D effect
  const renderSwitcher = (s, i) => !s.collected && (
    <div
      key={i}
      style={{
        position: 'absolute',
        left: '50%',
        top: s.y,
        transform: 'translate(-50%, -50%)',
        width: 36,
        height: 36,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #e879f9 0%, #a855f7 50%, #7e22ce 100%)',
        boxShadow: '0 0 20px rgba(168,85,247,0.8), 0 0 40px rgba(168,85,247,0.4), inset 2px 2px 4px rgba(255,255,255,0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Star inside */}
      <div style={{
        width: 20,
        height: 20,
        background: 'linear-gradient(135deg, #fef08a, #fbbf24)',
        clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
      }} />
    </div>
  );

  // Render ball with 3D effect
  const renderBall = () => (
    <div style={{
      position: 'absolute',
      left: '50%',
      top: ball.y,
      transform: 'translate(-50%, -50%)',
      width: 32,
      height: 32,
      borderRadius: '50%',
      background: `radial-gradient(circle at 35% 35%, ${colors[ball.color]}cc 0%, ${colors[ball.color]} 50%, ${colors[ball.color]}99 100%)`,
      boxShadow: `0 0 20px ${colors[ball.color]}, 0 0 40px ${colors[ball.color]}80, inset -3px -3px 6px rgba(0,0,0,0.2), inset 3px 3px 6px rgba(255,255,255,0.3)`,
    }}>
      {/* Shine */}
      <div style={{
        position: 'absolute',
        top: 5,
        left: 6,
        width: 8,
        height: 6,
        background: 'rgba(255,255,255,0.5)',
        borderRadius: '50%',
        transform: 'rotate(-30deg)',
      }} />
    </div>
  );

  return (
    <div
      onClick={handleClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      {/* Background particles */}
      {[...Array(15)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 41) % 100}%`,
          top: `${(i * 67) % 100}%`,
          width: 3,
          height: 3,
          background: colors[i % 4],
          borderRadius: '50%',
          opacity: 0.2,
        }} />
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#facc15',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(250,204,21,0.5)',
            }}>
              COLOR SWITCH
            </div>
            <div style={{
              width: 90,
              height: 90,
              position: 'relative',
              marginBottom: 24,
            }}>
              {colors.map((c, i) => (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    width: 45,
                    height: 45,
                    border: `8px solid ${c}`,
                    borderRadius: '50%',
                    borderTopColor: 'transparent',
                    borderRightColor: 'transparent',
                    transform: `rotate(${i * 90}deg)`,
                    transformOrigin: '45px 45px',
                    left: 0,
                    top: 0,
                    boxShadow: `0 0 8px ${c}40`,
                  }}
                />
              ))}
              {/* Center ball preview */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 35%, #ef4444cc, #ef4444)',
                boxShadow: '0 0 10px #ef4444',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              MATCH YOUR COLOR TO PASS!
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
            {best > 0 && (
              <div style={{ fontSize: 14, color: '#facc15', marginTop: 16 }}>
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
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.4)',
            padding: '8px 24px',
            borderRadius: 20,
          }}>
            <span style={{
              color: 'white',
              fontWeight: 'bold',
              fontSize: 32,
              textShadow: '0 2px 4px rgba(0,0,0,0.5)',
            }}>
              {score}
            </span>
          </div>

          {/* Color indicator */}
          <div style={{
            position: 'absolute',
            top: 60,
            left: '50%',
            transform: 'translateX(-50%)',
            color: colors[ball.color],
            fontSize: 12,
            fontWeight: 'bold',
            textTransform: 'uppercase',
            textShadow: `0 0 10px ${colors[ball.color]}`,
          }}>
            {colorNames[ball.color]}
          </div>

          {/* Color switchers */}
          {switchers.map((s, i) => renderSwitcher(s, i))}

          {/* Obstacles */}
          {obstacles.map((o, i) => renderObstacle(o, i))}

          {/* Ball */}
          {renderBall()}
        </>
      )}

      {/* Game over overlay */}
      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              GAME OVER
            </div>
            <div style={{
              fontSize: 56,
              fontWeight: 'bold',
              color: '#fff',
              marginBottom: 8,
            }}>
              {score}
            </div>
            {score >= best && score > 0 && (
              <div style={{
                color: '#facc15',
                fontSize: 16,
                marginBottom: 8,
                textShadow: '0 0 10px rgba(250,204,21,0.5)',
              }}>
                NEW BEST!
              </div>
            )}
            <div style={{
              fontSize: 14,
              marginTop: 16,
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

export default ColorSwitch;
