import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const StackTower = ({ isActive }) => {
  const [blocks, setBlocks] = useState([{ x: 175, w: 100 }]);
  const [curr, setCurr] = useState({ x: 50, w: 100, dir: 1 });
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [perfect, setPerfect] = useState(0);

  const resetGame = useCallback(() => {
    setBlocks([{ x: 175, w: 100 }]);
    setCurr({ x: 50, w: 100, dir: 1 });
    setScore(0);
    setOver(false);
    setPerfect(0);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || over || !started) return;

    const speed = Math.min(5, 2.5 + score * 0.1);

    const loop = setInterval(() => {
      setCurr(b => {
        let x = b.x + b.dir * speed;
        let dir = b.dir;
        if (x > 320 || x < 30) dir = -dir;
        return { ...b, x, dir };
      });
    }, 16);

    return () => clearInterval(loop);
  }, [isActive, over, started, score]);

  const place = (e) => {
    e?.stopPropagation?.();

    if (!started || over) {
      resetGame();
      return;
    }

    const last = blocks[blocks.length - 1];
    const overlap = Math.min(last.x + last.w / 2, curr.x + curr.w / 2) - Math.max(last.x - last.w / 2, curr.x - curr.w / 2);

    if (overlap <= 0) {
      setOver(true);
      setBest(b => Math.max(b, score));
      sounds.gameOver();
      return;
    }

    // Check for perfect placement
    const isPerfect = Math.abs(curr.x - last.x) < 5;

    if (isPerfect) {
      setPerfect(p => p + 1);
      sounds.levelUp();
    } else {
      setPerfect(0);
      sounds.place();
    }

    const nx = isPerfect ? last.x : (Math.max(last.x - last.w / 2, curr.x - curr.w / 2) + Math.min(last.x + last.w / 2, curr.x + curr.w / 2)) / 2;
    const nw = isPerfect ? curr.w : overlap;

    setBlocks([...blocks, { x: nx, w: nw }]);
    setCurr({ x: curr.dir > 0 ? 30 : 320, w: nw, dir: curr.dir });
    setScore(s => s + 1);
  };

  const getBlockGradient = (index) => {
    const hue = (index * 20) % 360;
    return `linear-gradient(180deg, hsl(${hue}, 70%, 65%) 0%, hsl(${hue}, 70%, 50%) 50%, hsl(${hue}, 70%, 40%) 100%)`;
  };

  const getBlockShadowColor = (index) => {
    const hue = (index * 20) % 360;
    return `hsl(${hue}, 70%, 30%)`;
  };

  return (
    <div
      onClick={place}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0c1929 0%, #1e3a5f 50%, #1e3a8a 100%)',
        cursor: 'pointer'
      }}
    >
      {/* Background stars */}
      {[...Array(20)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 47) % 100}%`,
          top: `${(i * 31) % 60}%`,
          width: 2,
          height: 2,
          background: 'white',
          borderRadius: '50%',
          opacity: 0.5 + Math.random() * 0.5,
        }} />
      ))}

      {/* Score */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        color: 'white',
        fontSize: 36,
        fontWeight: 'bold',
        textShadow: '0 0 20px rgba(96,165,250,0.5), 2px 2px 4px rgba(0,0,0,0.5)',
        zIndex: 10,
      }}>
        {score}
      </div>

      {/* Perfect indicator */}
      {perfect >= 2 && started && !over && (
        <div style={{
          position: 'absolute',
          top: 60,
          left: '50%',
          transform: 'translateX(-50%)',
          color: '#facc15',
          fontSize: 18,
          fontWeight: 'bold',
          textShadow: '0 0 15px rgba(250,204,21,0.6)',
          zIndex: 10,
        }}>
          PERFECT x{perfect}!
        </div>
      )}

      {/* Stacked blocks */}
      {blocks.slice(-12).map((b, i) => {
        const actualIndex = blocks.length - 12 + i;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: b.x - b.w / 2,
              bottom: 50 + i * 28,
              width: b.w,
              height: 26,
              background: getBlockGradient(actualIndex),
              borderRadius: 4,
              boxShadow: `0 4px 0 ${getBlockShadowColor(actualIndex)}, 0 6px 12px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.3), inset 0 -2px 4px rgba(0,0,0,0.2)`
            }}
          />
        );
      })}

      {/* Moving block */}
      {!over && started && (
        <div
          style={{
            position: 'absolute',
            left: curr.x - curr.w / 2,
            bottom: 50 + blocks.length * 28,
            width: curr.w,
            height: 26,
            background: getBlockGradient(blocks.length),
            borderRadius: 4,
            boxShadow: `0 4px 0 ${getBlockShadowColor(blocks.length)}, 0 8px 24px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.3)`
          }}
        />
      )}

      {/* Ground */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 50,
        background: 'linear-gradient(180deg, #4b5563 0%, #374151 50%, #1f2937 100%)',
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1)',
      }} />

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#38bdf8',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(56,189,248,0.5)',
              fontWeight: 'bold',
            }}>
              STACK TOWER
            </div>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              marginBottom: 24
            }}>
              {[80, 100, 90].map((w, i) => (
                <div key={i} style={{
                  width: w,
                  height: 24,
                  background: getBlockGradient(i),
                  borderRadius: 4,
                  margin: '0 auto',
                  boxShadow: `0 3px 0 ${getBlockShadowColor(i)}, inset 0 2px 4px rgba(255,255,255,0.3)`,
                }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              STACK THE BLOCKS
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

      {/* Game over overlay */}
      {over && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
              fontWeight: 'bold',
            }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {score}
            </div>
            <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 12 }}>
              HEIGHT REACHED
            </div>
            {score >= best && score > 0 && (
              <div style={{
                color: '#facc15',
                fontSize: 18,
                marginBottom: 12,
                textShadow: '0 0 15px rgba(250,204,21,0.5)',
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

export default StackTower;
