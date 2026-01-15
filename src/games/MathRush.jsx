import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const MathRush = ({ isActive }) => {
  const [prob, setProb] = useState({ n1: 5, n2: 3, op: '+', ans: 8 });
  const [opts, setOpts] = useState([8, 6, 10, 2]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const gen = useCallback(() => {
    const n1 = Math.floor(Math.random() * 12) + 1;
    const n2 = Math.floor(Math.random() * 12) + 1;
    const ops = ['+', '-', '×'];
    const op = ops[Math.floor(Math.random() * 3)];
    let ans;
    let displayN1 = n1, displayN2 = n2;

    if (op === '+') ans = n1 + n2;
    else if (op === '-') {
      displayN1 = Math.max(n1, n2);
      displayN2 = Math.min(n1, n2);
      ans = displayN1 - displayN2;
    }
    else ans = n1 * n2;

    const o = [ans];
    while (o.length < 4) {
      const w = ans + Math.floor(Math.random() * 20) - 10;
      if (w !== ans && w >= 0 && !o.includes(w)) o.push(w);
    }
    o.sort(() => Math.random() - 0.5);

    setProb({ n1: displayN1, n2: displayN2, op, ans });
    setOpts(o);
  }, []);

  const resetGame = useCallback(() => {
    setScore(0);
    setTime(30);
    setStreak(0);
    setFeedback(null);
    setStarted(true);
    gen();
    sounds.start();
  }, [gen]);

  useEffect(() => {
    if (!isActive || !started || time <= 0) return;
    const t = setInterval(() => {
      setTime(x => {
        if (x <= 1) {
          setBest(b => Math.max(b, score));
          sounds.gameOver();
          return 0;
        }
        return x - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [isActive, started, time, score]);

  const answer = (a) => {
    if (!started || time <= 0) {
      resetGame();
      return;
    }

    if (a === prob.ans) {
      const bonus = Math.floor(streak / 3) * 5;
      setScore(s => s + 10 + bonus);
      setStreak(s => s + 1);
      setFeedback({ correct: true, bonus });
      sounds.collect();
    } else {
      setStreak(0);
      setFeedback({ correct: false });
      sounds.wrong();
    }

    setTimeout(() => setFeedback(null), 300);
    gen();
  };

  const getGrade = () => {
    if (score >= 300) return { grade: 'S', color: '#facc15' };
    if (score >= 200) return { grade: 'A', color: '#22c55e' };
    if (score >= 150) return { grade: 'B', color: '#3b82f6' };
    if (score >= 100) return { grade: 'C', color: '#f97316' };
    return { grade: 'D', color: '#ef4444' };
  };

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #1e3a8a 0%, #2563eb 40%, #7c3aed 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {/* Decorative math symbols */}
      {['+', '-', '×', '=', '÷'].map((sym, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 25) % 100}%`,
          top: `${10 + (i * 20) % 80}%`,
          fontSize: 48,
          color: 'rgba(255,255,255,0.05)',
          fontWeight: 'bold',
          transform: `rotate(${i * 15 - 30}deg)`,
        }}>
          {sym}
        </div>
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#fff',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(147,197,253,0.5)',
              fontWeight: 'bold',
            }}>
              MATH RUSH
            </div>
            <div style={{
              display: 'flex',
              gap: 12,
              marginBottom: 24,
              alignItems: 'center',
            }}>
              {['2', '+', '2', '='].map((c, i) => (
                <div key={i} style={{
                  width: 40,
                  height: 40,
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.2), rgba(255,255,255,0.1))',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 24,
                  color: '#fff',
                  fontWeight: 'bold',
                  boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.2), 0 4px 8px rgba(0,0,0,0.2)',
                }}>
                  {c}
                </div>
              ))}
              <div style={{
                width: 44,
                height: 44,
                background: 'linear-gradient(180deg, #86efac 0%, #22c55e 50%, #15803d 100%)',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                color: '#fff',
                fontWeight: 'bold',
                boxShadow: '0 0 15px rgba(34,197,94,0.5), inset 0 2px 4px rgba(255,255,255,0.3)',
              }}>
                4
              </div>
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              SOLVE AS MANY AS YOU CAN!
            </div>
            <div
              onClick={resetGame}
              style={{
                fontSize: 14,
                color: '#22c55e',
                padding: '14px 28px',
                border: '2px solid #22c55e',
                borderRadius: 8,
                cursor: 'pointer',
                boxShadow: '0 0 20px rgba(34,197,94,0.3)',
              }}
            >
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

      {started && time > 0 && (
        <>
          {/* Header */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            padding: '0 16px',
            marginBottom: 16
          }}>
            <div style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
              SCORE: {score}
            </div>
            <div style={{
              color: time <= 10 ? '#ef4444' : 'white',
              fontWeight: 'bold',
              fontSize: 16
            }}>
              {time}s
            </div>
          </div>

          {/* Streak indicator */}
          {streak > 0 && (
            <div style={{
              color: '#facc15',
              fontSize: 12,
              marginBottom: 8
            }}>
              {streak} STREAK! {streak >= 3 && `(+${Math.floor(streak / 3) * 5} bonus)`}
            </div>
          )}

          {/* Problem */}
          <div style={{
            color: 'white',
            fontSize: 48,
            fontWeight: 'bold',
            marginBottom: 36,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.3), rgba(0,0,0,0.5))',
            padding: '20px 40px',
            borderRadius: 20,
            transform: feedback ? (feedback.correct ? 'scale(1.05)' : 'scale(0.95)') : 'scale(1)',
            transition: 'transform 0.15s',
            boxShadow: '0 8px 24px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.1)',
            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
          }}>
            {prob.n1} {prob.op} {prob.n2} = ?
          </div>

          {/* Answer options */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 16
          }}>
            {opts.map((o, i) => (
              <button
                key={i}
                onClick={() => answer(o)}
                style={{
                  width: 100,
                  height: 70,
                  background: 'linear-gradient(180deg, #ffffff 0%, #f0f0f0 50%, #e0e0e0 100%)',
                  borderRadius: 16,
                  fontWeight: 'bold',
                  fontSize: 32,
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 6px 0 #b0b0b0, 0 8px 16px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.8)',
                  color: '#374151',
                  transition: 'transform 0.1s, box-shadow 0.1s',
                }}
                onTouchStart={(e) => {
                  e.currentTarget.style.transform = 'translateY(3px)';
                  e.currentTarget.style.boxShadow = '0 3px 0 #b0b0b0, 0 4px 8px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.8)';
                }}
                onTouchEnd={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 6px 0 #b0b0b0, 0 8px 16px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.8)';
                }}
              >
                {o}
              </button>
            ))}
          </div>

          {/* Feedback */}
          {feedback && (
            <div style={{
              position: 'absolute',
              top: '30%',
              fontSize: 48,
              color: feedback.correct ? '#22c55e' : '#ef4444',
              fontWeight: 'bold',
              textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
            }}>
              {feedback.correct ? (feedback.bonus > 0 ? `+${10 + feedback.bonus}` : '+10') : 'X'}
            </div>
          )}
        </>
      )}

      {started && time <= 0 && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 72,
              color: getGrade().color,
              fontWeight: 'bold',
              marginBottom: 12,
              textShadow: `0 0 40px ${getGrade().color}`,
            }}>
              {getGrade().grade}
            </div>
            <div style={{ fontSize: 24, color: '#fff', marginBottom: 8 }}>TIME'S UP!</div>
            <div style={{ fontSize: 40, color: '#fff', marginBottom: 12, fontWeight: 'bold' }}>
              {score}
            </div>
            {score > best && score > 0 && (
              <div style={{
                color: '#facc15',
                fontSize: 18,
                marginBottom: 12,
                textShadow: '0 0 15px rgba(250,204,21,0.5)',
              }}>
                NEW BEST!
              </div>
            )}
            <div
              onClick={resetGame}
              style={{
                fontSize: 14,
                marginTop: 16,
                color: '#60a5fa',
                padding: '12px 24px',
                border: '2px solid #60a5fa',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              TAP TO RETRY
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MathRush;
