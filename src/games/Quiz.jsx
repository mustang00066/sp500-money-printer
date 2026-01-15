import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const Quiz = ({ isActive }) => {
  const allQuestions = [
    { q: "Capital of France?", a: "Paris", o: ["London", "Paris", "Berlin", "Rome"] },
    { q: "Largest planet?", a: "Jupiter", o: ["Mars", "Saturn", "Jupiter", "Neptune"] },
    { q: "H2O is?", a: "Water", o: ["Fire", "Water", "Air", "Earth"] },
    { q: "Fastest land animal?", a: "Cheetah", o: ["Lion", "Cheetah", "Horse", "Deer"] },
    { q: "Biggest ocean?", a: "Pacific", o: ["Atlantic", "Pacific", "Indian", "Arctic"] },
    { q: "How many continents?", a: "7", o: ["5", "6", "7", "8"] },
    { q: "Sun is a...", a: "Star", o: ["Planet", "Star", "Moon", "Comet"] },
    { q: "Hardest natural substance?", a: "Diamond", o: ["Gold", "Iron", "Diamond", "Steel"] },
    { q: "Largest mammal?", a: "Blue Whale", o: ["Elephant", "Blue Whale", "Giraffe", "Hippo"] },
    { q: "Speed of light travels in?", a: "Vacuum", o: ["Water", "Air", "Vacuum", "Glass"] }
  ];

  const [questions, setQuestions] = useState([]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [sel, setSel] = useState(null);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [streak, setStreak] = useState(0);

  const resetGame = useCallback(() => {
    // Shuffle and pick 5 questions
    const shuffled = [...allQuestions].sort(() => Math.random() - 0.5).slice(0, 5);
    setQuestions(shuffled);
    setI(0);
    setScore(0);
    setSel(null);
    setDone(false);
    setStreak(0);
    setStarted(true);
    sounds.start();
  }, []);

  const answer = (o) => {
    if (sel !== null) return;
    setSel(o);

    const isCorrect = o === questions[i].a;
    if (isCorrect) {
      const bonus = streak >= 2 ? 10 : 0;
      setScore(s => s + 20 + bonus);
      setStreak(s => s + 1);
      sounds.collect();
    } else {
      setStreak(0);
      sounds.wrong();
    }

    setTimeout(() => {
      if (i < questions.length - 1) {
        setI(x => x + 1);
        setSel(null);
      } else {
        setDone(true);
        setBest(b => Math.max(b, score + (isCorrect ? 20 : 0)));
        if (score + (isCorrect ? 20 : 0) >= 80) {
          sounds.levelUp();
        } else {
          sounds.gameOver();
        }
      }
    }, 800);
  };

  const getGrade = () => {
    if (score >= 100) return { grade: 'S', color: '#facc15' };
    if (score >= 80) return { grade: 'A', color: '#22c55e' };
    if (score >= 60) return { grade: 'B', color: '#3b82f6' };
    if (score >= 40) return { grade: 'C', color: '#f97316' };
    return { grade: 'D', color: '#ef4444' };
  };

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #312e81 0%, #4f46e5 40%, #7c3aed 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
    >
      {/* Decorative elements */}
      <div style={{
        position: 'absolute',
        top: 40,
        right: 30,
        width: 80,
        height: 80,
        background: 'radial-gradient(circle at 30% 30%, rgba(250,204,21,0.3), transparent)',
        borderRadius: '50%',
        filter: 'blur(20px)',
      }} />
      <div style={{
        position: 'absolute',
        bottom: 60,
        left: 20,
        width: 100,
        height: 100,
        background: 'radial-gradient(circle at 30% 30%, rgba(34,197,94,0.2), transparent)',
        borderRadius: '50%',
        filter: 'blur(25px)',
      }} />

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#fff',
              marginBottom: 24,
              textShadow: '0 0 30px rgba(167,139,250,0.8)',
              fontWeight: 'bold',
            }}>
              TRIVIA QUIZ
            </div>
            <div style={{
              display: 'flex',
              gap: 12,
              marginBottom: 24
            }}>
              <div style={{
                width: 50,
                height: 50,
                background: 'linear-gradient(135deg, #86efac 0%, #22c55e 50%, #15803d 100%)',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 'bold',
                fontSize: 24,
                boxShadow: '0 4px 15px rgba(34,197,94,0.5), inset 0 2px 4px rgba(255,255,255,0.3)',
              }}>?</div>
              <div style={{
                width: 50,
                height: 50,
                background: 'linear-gradient(135deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 'bold',
                fontSize: 24,
                boxShadow: '0 4px 15px rgba(59,130,246,0.5), inset 0 2px 4px rgba(255,255,255,0.3)',
              }}>!</div>
            </div>
            <div style={{ fontSize: 12, color: '#a5b4fc', marginBottom: 20 }}>
              5 QUESTIONS - TEST YOUR KNOWLEDGE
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

      {started && !done && questions.length > 0 && (
        <>
          {/* Progress */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            marginBottom: 16
          }}>
            <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>
              Q{i + 1}/{questions.length}
            </div>
            <div style={{ color: '#facc15', fontSize: 14, fontWeight: 'bold' }}>
              {score} pts
            </div>
          </div>

          {/* Progress bar */}
          <div style={{
            width: '100%',
            height: 4,
            background: 'rgba(255,255,255,0.2)',
            borderRadius: 2,
            marginBottom: 24
          }}>
            <div style={{
              width: `${((i + 1) / questions.length) * 100}%`,
              height: '100%',
              background: '#22c55e',
              borderRadius: 2,
              transition: 'width 0.3s'
            }} />
          </div>

          {/* Streak indicator */}
          {streak >= 2 && (
            <div style={{ color: '#facc15', fontSize: 12, marginBottom: 8 }}>
              {streak} STREAK! (+10 bonus)
            </div>
          )}

          {/* Question */}
          <div style={{
            color: 'white',
            fontSize: 22,
            fontWeight: 'bold',
            marginBottom: 32,
            textAlign: 'center',
            lineHeight: 1.4
          }}>
            {questions[i].q}
          </div>

          {/* Options */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 12,
            width: '100%',
            maxWidth: 320
          }}>
            {questions[i].o.map((o, j) => {
              let bg = 'linear-gradient(180deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.1) 100%)';
              let shadow = 'inset 0 2px 4px rgba(255,255,255,0.2), 0 4px 8px rgba(0,0,0,0.2)';
              if (sel !== null) {
                if (o === questions[i].a) {
                  bg = 'linear-gradient(180deg, #86efac 0%, #22c55e 50%, #15803d 100%)';
                  shadow = '0 0 20px rgba(34,197,94,0.6), inset 0 2px 4px rgba(255,255,255,0.3)';
                } else if (sel === o) {
                  bg = 'linear-gradient(180deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)';
                  shadow = '0 0 20px rgba(239,68,68,0.6), inset 0 2px 4px rgba(255,255,255,0.3)';
                }
              }

              return (
                <button
                  key={j}
                  onClick={() => answer(o)}
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    fontWeight: 'bold',
                    border: '1px solid rgba(255,255,255,0.2)',
                    cursor: sel === null ? 'pointer' : 'default',
                    color: 'white',
                    background: bg,
                    fontSize: 14,
                    transition: 'all 0.2s',
                    transform: sel === o ? 'scale(0.95)' : 'scale(1)',
                    boxShadow: shadow,
                    textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                  }}
                >
                  {o}
                </button>
              );
            })}
          </div>
        </>
      )}

      {done && (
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
            <div style={{ fontSize: 24, color: '#fff', marginBottom: 8 }}>QUIZ COMPLETE!</div>
            <div style={{
              fontSize: 36,
              color: '#fff',
              marginBottom: 12,
              fontWeight: 'bold',
            }}>
              {score} / 100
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

export default Quiz;
