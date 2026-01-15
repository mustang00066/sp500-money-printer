import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const ColorMatch = ({ isActive }) => {
  const colors = ['red', 'blue', 'green', 'yellow'];
  const cmap = { red: '#EF4444', blue: '#3B82F6', green: '#22C55E', yellow: '#EAB308' };

  const [curr, setCurr] = useState({ word: 'red', color: 'blue' });
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const newRound = useCallback(() => {
    setCurr({
      word: colors[Math.floor(Math.random() * 4)],
      color: colors[Math.floor(Math.random() * 4)]
    });
  }, []);

  const resetGame = useCallback(() => {
    setScore(0);
    setTime(30);
    setStreak(0);
    setFeedback(null);
    setStarted(true);
    newRound();
    sounds.start();
  }, [newRound]);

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

  const answer = (match) => {
    if (!started || time <= 0) {
      resetGame();
      return;
    }

    const correct = match === (curr.word === curr.color);
    if (correct) {
      const bonus = streak >= 5 ? 5 : 0;
      setScore(s => s + 10 + bonus);
      setStreak(s => s + 1);
      setFeedback({ correct: true });
      sounds.collect();
    } else {
      setStreak(0);
      setFeedback({ correct: false });
      sounds.wrong();
    }

    setTimeout(() => setFeedback(null), 200);
    newRound();
  };

  const getGrade = () => {
    if (score >= 250) return { grade: 'S', color: '#facc15' };
    if (score >= 180) return { grade: 'A', color: '#22c55e' };
    if (score >= 120) return { grade: 'B', color: '#3b82f6' };
    if (score >= 80) return { grade: 'C', color: '#f97316' };
    return { grade: 'D', color: '#ef4444' };
  };

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {/* Background decoration */}
      {[...Array(6)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 45) % 100}%`,
          top: `${(i * 38) % 100}%`,
          width: 70,
          height: 70,
          background: 'radial-gradient(circle, rgba(148,163,184,0.1) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#fff',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(255,255,255,0.3)',
              fontWeight: 'bold',
            }}>
              COLOR MATCH
            </div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
              {colors.map(c => (
                <div key={c} style={{
                  width: 36,
                  height: 36,
                  background: `radial-gradient(circle at 35% 35%, ${cmap[c]}99, ${cmap[c]})`,
                  borderRadius: 8,
                  boxShadow: `0 4px 0 ${cmap[c]}99, 0 0 15px ${cmap[c]}66`,
                }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              Does the COLOR match the WORD?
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
            <div style={{
              color: '#fef08a',
              fontWeight: 'bold',
              fontSize: 18,
              background: 'linear-gradient(180deg, rgba(202,138,4,0.3), rgba(161,98,7,0.5))',
              padding: '8px 16px',
              borderRadius: 10,
            }}>
              {score}
            </div>
            <div style={{
              color: time <= 10 ? '#fca5a5' : 'white',
              fontWeight: 'bold',
              fontSize: 18,
              background: time <= 10
                ? 'linear-gradient(180deg, rgba(185,28,28,0.4), rgba(127,29,29,0.6))'
                : 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
              padding: '8px 16px',
              borderRadius: 10,
              boxShadow: time <= 10 ? '0 0 15px rgba(239,68,68,0.3)' : 'none',
            }}>
              {time}s
            </div>
          </div>

          {/* Streak indicator */}
          {streak >= 3 && (
            <div style={{
              color: '#facc15',
              fontSize: 14,
              marginBottom: 12,
              fontWeight: 'bold',
              textShadow: '0 0 10px rgba(250,204,21,0.5)',
            }}>
              {streak} STREAK! {streak >= 5 && '(+5 bonus)'}
            </div>
          )}

          {/* Color Word */}
          <div style={{
            fontSize: 64,
            fontWeight: 'bold',
            marginBottom: 32,
            color: cmap[curr.color],
            textShadow: `0 0 30px ${cmap[curr.color]}, 2px 2px 4px rgba(0,0,0,0.5)`,
            transform: feedback ? (feedback.correct ? 'scale(1.1)' : 'scale(0.9)') : 'scale(1)',
            transition: 'transform 0.1s'
          }}>
            {curr.word.toUpperCase()}
          </div>

          <div style={{
            color: '#94a3b8',
            marginBottom: 28,
            fontSize: 14,
            background: 'rgba(0,0,0,0.3)',
            padding: '8px 16px',
            borderRadius: 8,
          }}>
            Does the COLOR match the WORD?
          </div>

          {/* Answer buttons */}
          <div style={{ display: 'flex', gap: 24 }}>
            <button
              onClick={() => answer(true)}
              style={{
                background: 'linear-gradient(180deg, #86efac 0%, #22c55e 50%, #15803d 100%)',
                color: 'white',
                padding: '20px 44px',
                borderRadius: 14,
                fontSize: 24,
                fontWeight: 'bold',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 0 #166534, 0 8px 16px rgba(0,0,0,0.3)',
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
              }}
            >
              YES
            </button>
            <button
              onClick={() => answer(false)}
              style={{
                background: 'linear-gradient(180deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)',
                color: 'white',
                padding: '20px 44px',
                borderRadius: 14,
                fontSize: 24,
                fontWeight: 'bold',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 0 #991b1b, 0 8px 16px rgba(0,0,0,0.3)',
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
              }}
            >
              NO
            </button>
          </div>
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
              textShadow: `0 0 30px ${getGrade().color}`,
            }}>
              {getGrade().grade}
            </div>
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 8,
              textShadow: '0 0 15px rgba(239,68,68,0.5)',
            }}>
              TIME'S UP!
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 12, color: '#fff' }}>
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

export default ColorMatch;
