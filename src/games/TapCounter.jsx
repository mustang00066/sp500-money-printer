import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const TapCounter = ({ isActive }) => {
  const [count, setCount] = useState(0);
  const [time, setTime] = useState(10);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState(0);

  const resetGame = useCallback(() => {
    setCount(0);
    setTime(10);
    setDone(false);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || !started || done) return;
    const t = setInterval(() => {
      setTime(x => {
        if (x <= 1) {
          setDone(true);
          setCount(c => {
            setBest(b => Math.max(b, c));
            return c;
          });
          sounds.gameOver();
          return 0;
        }
        return x - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [isActive, started, done]);

  const tap = (e) => {
    e?.stopPropagation?.();
    if (!started || done) {
      resetGame();
      return;
    }
    setCount(c => c + 1);
    sounds.tap();
  };

  const getGrade = () => {
    const tps = count / 10;
    if (tps >= 10) return { grade: 'S', color: '#facc15' };
    if (tps >= 8) return { grade: 'A', color: '#22c55e' };
    if (tps >= 6) return { grade: 'B', color: '#3b82f6' };
    if (tps >= 4) return { grade: 'C', color: '#f97316' };
    return { grade: 'D', color: '#ef4444' };
  };

  return (
    <div
      onClick={tap}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #ea580c 0%, #dc2626 50%, #b91c1c 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer'
      }}
    >
      {/* Background decoration */}
      {[...Array(8)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 40) % 100}%`,
          top: `${(i * 35) % 100}%`,
          width: 80,
          height: 80,
          background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      ))}

      {started && !done && (
        <>
          <div style={{
            color: 'white',
            fontSize: 96,
            fontWeight: 'bold',
            marginBottom: 20,
            textShadow: '0 6px 0 rgba(0,0,0,0.3), 0 0 40px rgba(255,255,255,0.3)'
          }}>
            {count}
          </div>
          <div style={{
            color: time <= 3 ? '#fef08a' : 'rgba(255,255,255,0.95)',
            fontSize: 32,
            fontWeight: 'bold',
            background: time <= 3
              ? 'linear-gradient(180deg, rgba(202,138,4,0.5), rgba(161,98,7,0.7))'
              : 'linear-gradient(180deg, rgba(0,0,0,0.3), rgba(0,0,0,0.5))',
            padding: '12px 32px',
            borderRadius: 16,
            boxShadow: time <= 3 ? '0 0 20px rgba(250,204,21,0.4)' : 'none',
          }}>
            {time}s
          </div>
          <div style={{
            color: 'rgba(255,255,255,0.8)',
            fontSize: 14,
            marginTop: 24,
            fontWeight: 'bold',
            letterSpacing: 2,
          }}>
            TAP FAST!
          </div>
        </>
      )}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#f97316',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(249,115,22,0.5)',
              fontWeight: 'bold',
            }}>
              TAP COUNTER
            </div>
            <div style={{
              marginBottom: 24,
              width: 100,
              height: 100,
              background: 'radial-gradient(circle at 40% 40%, #fca5a5 0%, #ef4444 40%, #b91c1c 100%)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 0 #991b1b, 0 12px 24px rgba(0,0,0,0.4), inset 0 4px 8px rgba(255,255,255,0.2)',
            }}>
              <div style={{
                width: 24,
                height: 24,
                background: 'radial-gradient(circle at 40% 40%, #ffffff, #e0e0e0)',
                borderRadius: '50%',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              TAP AS FAST AS YOU CAN!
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
                BEST: {best} taps
              </div>
            )}
          </div>
        </div>
      )}

      {done && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 72,
              fontWeight: 'bold',
              color: getGrade().color,
              marginBottom: 12,
              textShadow: `0 0 30px ${getGrade().color}`,
            }}>
              {getGrade().grade}
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {count}
            </div>
            <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 16 }}>
              {(count / 10).toFixed(1)} taps per second
            </div>
            {count > best && count > 0 && (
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

export default TapCounter;
