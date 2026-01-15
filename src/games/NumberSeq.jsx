import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const NumberSeq = ({ isActive }) => {
  const [nums, setNums] = useState([]);
  const [next, setNext] = useState(1);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [lastTap, setLastTap] = useState(null);

  const generateNums = useCallback(() => {
    const n = [];
    for (let i = 1; i <= 16; i++) {
      n.push({
        num: i,
        x: Math.random() * 260 + 40,
        y: Math.random() * 340 + 80
      });
    }
    return n;
  }, []);

  const resetGame = useCallback(() => {
    setNums(generateNums());
    setNext(1);
    setScore(0);
    setTime(30);
    setStarted(true);
    sounds.start();
  }, [generateNums]);

  useEffect(() => {
    if (!isActive || !started || next > 16 || time <= 0) return;

    const timer = setInterval(() => {
      setTime(t => {
        if (t <= 1) {
          setBest(b => Math.max(b, score));
          sounds.gameOver();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, started, next, time, score]);

  const tap = (n, x, y) => {
    if (!started || time <= 0) return;

    if (n === next) {
      const timeBonus = time > 20 ? 5 : time > 10 ? 3 : 0;
      setScore(s => s + 10 + timeBonus);
      setNums(x => x.filter(y => y.num !== n));
      setNext(x => x + 1);
      setLastTap({ x, y, correct: true });
      sounds.collect();

      if (n === 16) {
        setBest(b => Math.max(b, score + 10 + timeBonus + time * 2));
        setScore(s => s + time * 2); // Time bonus
        sounds.levelUp();
      }
    } else {
      setLastTap({ x, y, correct: false });
      sounds.wrong();
    }

    setTimeout(() => setLastTap(null), 300);
  };

  const handleContainerClick = () => {
    if (!started || next > 16 || time <= 0) {
      resetGame();
    }
  };

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{ background: 'linear-gradient(180deg, #065f46 0%, #0d9488 40%, #0891b2 100%)' }}
    >
      {/* Background decorations */}
      {[...Array(8)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 40) % 100}%`,
          top: `${(i * 55) % 100}%`,
          width: 60,
          height: 60,
          background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      ))}

      {/* UI */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: 16,
        color: 'white',
        fontWeight: 'bold',
        background: 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
        padding: '8px 16px',
        borderRadius: 12,
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1), 0 4px 8px rgba(0,0,0,0.3)',
      }}>
        NEXT: {next > 16 ? 'DONE!' : next}
      </div>
      <div style={{
        position: 'absolute',
        top: 16,
        right: 16,
        display: 'flex',
        gap: 12
      }}>
        <div style={{
          color: time <= 10 ? '#fca5a5' : 'white',
          fontWeight: 'bold',
          background: time <= 10
            ? 'linear-gradient(180deg, rgba(239,68,68,0.3), rgba(185,28,28,0.5))'
            : 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
          padding: '8px 16px',
          borderRadius: 12,
          boxShadow: time <= 10
            ? '0 0 15px rgba(239,68,68,0.3), inset 0 2px 4px rgba(255,255,255,0.1)'
            : 'inset 0 2px 4px rgba(255,255,255,0.1), 0 4px 8px rgba(0,0,0,0.3)',
        }}>
          {time}s
        </div>
        <div style={{
          color: '#fef08a',
          fontWeight: 'bold',
          background: 'linear-gradient(180deg, rgba(250,204,21,0.2), rgba(202,138,4,0.3))',
          padding: '8px 16px',
          borderRadius: 12,
          boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1), 0 4px 8px rgba(0,0,0,0.3)',
        }}>
          {score}
        </div>
      </div>

      {/* Numbers */}
      {nums.map(n => (
        <div
          key={n.num}
          onClick={(e) => { e.stopPropagation(); tap(n.num, n.x, n.y); }}
          style={{
            position: 'absolute',
            left: n.x - 24,
            top: n.y - 24,
            width: 48,
            height: 48,
            background: n.num === next
              ? 'radial-gradient(circle at 35% 35%, #fef9c3 0%, #facc15 50%, #ca8a04 100%)'
              : 'radial-gradient(circle at 35% 35%, #ffffff 0%, #f0f0f0 50%, #d0d0d0 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: 18,
            cursor: 'pointer',
            boxShadow: n.num === next
              ? '0 0 25px rgba(250,204,21,0.8), 0 4px 12px rgba(0,0,0,0.4), inset -2px -2px 4px rgba(0,0,0,0.2), inset 2px 2px 4px rgba(255,255,255,0.5)'
              : '0 4px 12px rgba(0,0,0,0.4), inset -2px -2px 4px rgba(0,0,0,0.1), inset 2px 2px 4px rgba(255,255,255,0.8)',
            color: n.num === next ? '#713f12' : '#374151',
            transition: 'all 0.2s',
            transform: n.num === next ? 'scale(1.1)' : 'scale(1)',
          }}
        >
          {n.num}
        </div>
      ))}

      {/* Tap feedback */}
      {lastTap && (
        <div style={{
          position: 'absolute',
          left: lastTap.x,
          top: lastTap.y - 30,
          color: lastTap.correct ? '#22c55e' : '#ef4444',
          fontSize: 24,
          fontWeight: 'bold',
          pointerEvents: 'none'
        }}>
          {lastTap.correct ? '+10' : 'X'}
        </div>
      )}

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#14b8a6',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(20,184,166,0.5)',
              fontWeight: 'bold',
            }}>
              NUMBER SEQUENCE
            </div>
            <div style={{
              display: 'flex',
              gap: 10,
              marginBottom: 24
            }}>
              {[1, 2, 3, 4].map(n => (
                <div key={n} style={{
                  width: 44,
                  height: 44,
                  background: n === 1
                    ? 'radial-gradient(circle at 35% 35%, #fef9c3, #facc15, #ca8a04)'
                    : 'radial-gradient(circle at 35% 35%, #fff, #f0f0f0, #d0d0d0)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: 18,
                  color: n === 1 ? '#713f12' : '#374151',
                  boxShadow: n === 1
                    ? '0 0 15px rgba(250,204,21,0.6), inset -2px -2px 4px rgba(0,0,0,0.2)'
                    : '0 4px 8px rgba(0,0,0,0.3), inset -2px -2px 4px rgba(0,0,0,0.1)',
                }}>
                  {n}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              TAP 1-16 IN ORDER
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

      {/* Complete overlay */}
      {next > 16 && started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#22c55e',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
            }}>
              COMPLETE!
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {score}
            </div>
            <div style={{ fontSize: 16, color: '#14b8a6', marginBottom: 12 }}>
              +{time * 2} time bonus!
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

      {/* Time up overlay */}
      {time <= 0 && next <= 16 && started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              TIME'S UP!
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {score}
            </div>
            <div style={{ fontSize: 16, color: '#888', marginBottom: 12 }}>
              Reached: {next - 1}/16
            </div>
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

export default NumberSeq;
