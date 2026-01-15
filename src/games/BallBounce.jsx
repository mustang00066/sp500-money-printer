import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const BallBounce = ({ isActive }) => {
  const [ball, setBall] = useState({ x: 175, y: 100, vx: 3, vy: 0 });
  const [platforms, setPlatforms] = useState([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const frameRef = useRef();

  const resetGame = useCallback(() => {
    setBall({ x: 175, y: 100, vx: 3, vy: 0 });
    setPlatforms([
      { x: 150, y: 200, w: 100, color: '#3b82f6' },
      { x: 100, y: 320, w: 80, color: '#22c55e' },
      { x: 200, y: 440, w: 90, color: '#f97316' }
    ]);
    setScore(0);
    setGameOver(false);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || gameOver || !started) return;

    const loop = () => {
      setBall(b => {
        let { x, y, vx, vy } = b;
        vy += 0.35;
        x += vx;
        y += vy;

        if (x < 15 || x > 335) {
          vx = -vx;
          sounds.tap();
        }

        if (y > 520) {
          setGameOver(true);
          setBest(best => Math.max(best, score));
          sounds.gameOver();
          return b;
        }

        for (const p of platforms) {
          if (y >= p.y - 12 && y <= p.y + 8 && x >= p.x - 5 && x <= p.x + p.w + 5 && vy > 0) {
            vy = -11;
            setScore(s => s + 10);
            sounds.jump();
          }
        }

        return { x, y, vx, vy };
      });

      // Move platforms up and spawn new ones
      setPlatforms(plats => {
        let newPlats = plats.map(p => ({ ...p, y: p.y + 1 })).filter(p => p.y < 550);
        if (newPlats.length < 5 && (newPlats.length === 0 || newPlats[newPlats.length - 1].y > 100)) {
          const colors = ['#3b82f6', '#22c55e', '#f97316', '#a855f7', '#ef4444'];
          newPlats.push({
            x: Math.random() * 200 + 50,
            y: -20,
            w: 70 + Math.random() * 50,
            color: colors[Math.floor(Math.random() * colors.length)]
          });
        }
        return newPlats;
      });

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, gameOver, started, platforms, score]);

  const tap = (e) => {
    if (!started || gameOver) {
      resetGame();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setBall(b => ({ ...b, vx: x < 175 ? -Math.abs(b.vx) - 1 : Math.abs(b.vx) + 1 }));
    sounds.tap();
  };

  return (
    <div onClick={tap} className="game-container" style={{ background: 'linear-gradient(135deg, #f43f5e, #e11d48)', cursor: 'pointer' }}>
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#fda4af', marginBottom: 20 }}>BALL BOUNCE</div>
            <div style={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #fde047, #facc15)',
              boxShadow: '0 4px 15px rgba(250, 204, 21, 0.5)',
              marginBottom: 20
            }} />
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              TAP LEFT/RIGHT TO STEER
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
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            color: 'white',
            fontWeight: 'bold',
            fontSize: 28,
            textShadow: '0 2px 4px rgba(0,0,0,0.3)'
          }}>
            {score}
          </div>

          {/* Platforms */}
          {platforms.map((p, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: p.x,
                top: p.y,
                width: p.w,
                height: 14,
                background: `linear-gradient(180deg, ${p.color}, ${p.color}aa)`,
                borderRadius: 7,
                boxShadow: `0 4px 8px ${p.color}44`
              }}
            />
          ))}

          {/* Ball */}
          <div style={{
            position: 'absolute',
            left: ball.x - 14,
            top: ball.y - 14,
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #fde047 0%, #facc15 50%, #f59e0b 100%)',
            boxShadow: '0 4px 12px rgba(250, 204, 21, 0.5), inset 0 -2px 4px rgba(0,0,0,0.2)',
            border: '2px solid #f59e0b'
          }} />

          {/* Direction indicators */}
          <div style={{
            position: 'absolute',
            bottom: 20,
            left: 20,
            color: 'rgba(255,255,255,0.5)',
            fontSize: 24
          }}>
            {'<'}
          </div>
          <div style={{
            position: 'absolute',
            bottom: 20,
            right: 20,
            color: 'rgba(255,255,255,0.5)',
            fontSize: 24
          }}>
            {'>'}
          </div>
        </>
      )}

      {/* Game Over */}
      {gameOver && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 8 }}>GAME OVER</div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8 }}>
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
    </div>
  );
};

export default BallBounce;
