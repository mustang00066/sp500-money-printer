import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const WordScramble = ({ isActive }) => {
  const words = ['REACT', 'GAME', 'PHONE', 'SWIPE', 'TOUCH', 'PLAY', 'PIXEL', 'SCORE', 'LEVEL', 'JUMP', 'BLAST', 'CRASH', 'SPEED', 'POWER'];
  const [word, setWord] = useState('');
  const [scrambled, setScrambled] = useState('');
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [msg, setMsg] = useState('');
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [time, setTime] = useState(60);
  const [gameOver, setGameOver] = useState(false);

  const newWord = useCallback(() => {
    const w = words[Math.floor(Math.random() * words.length)];
    let s = w.split('').sort(() => Math.random() - 0.5).join('');
    while (s === w) s = w.split('').sort(() => Math.random() - 0.5).join('');
    setWord(w);
    setScrambled(s);
    setInput('');
    setMsg('');
  }, []);

  const resetGame = useCallback(() => {
    setScore(0);
    setSolved(0);
    setTime(60);
    setGameOver(false);
    newWord();
    setStarted(true);
    sounds.start();
  }, [newWord]);

  React.useEffect(() => {
    if (!isActive || !started || gameOver) return;
    const timer = setInterval(() => {
      setTime(t => {
        if (t <= 1) {
          setGameOver(true);
          setBest(b => Math.max(b, score));
          sounds.gameOver();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isActive, started, gameOver, score]);

  const check = () => {
    if (!started || gameOver) return;
    if (input.toUpperCase() === word) {
      const points = word.length * 10;
      setScore(s => s + points);
      setSolved(s => s + 1);
      setMsg(`+${points}`);
      sounds.collect();
      setTimeout(newWord, 800);
    } else {
      setMsg('WRONG!');
      sounds.wrong();
    }
  };

  const skip = () => {
    if (!started || gameOver) return;
    newWord();
    sounds.tap();
  };

  const handleContainerClick = () => {
    if (!started || gameOver) {
      resetGame();
    }
  };

  // 3D letter tile rendering
  const renderLetter = (char, index) => (
    <div key={index} style={{
      width: 48,
      height: 56,
      background: 'linear-gradient(180deg, #fef9c3 0%, #facc15 40%, #ca8a04 100%)',
      borderRadius: 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 'bold',
      fontSize: 28,
      color: '#713f12',
      boxShadow: '0 5px 0 #a16207, 0 8px 12px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.5)',
      margin: 4,
      textShadow: '0 1px 0 rgba(255,255,255,0.5)',
    }}>
      {char}
    </div>
  );

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #047857 0%, #059669 40%, #0d9488 100%)',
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
          left: `${(i * 50) % 100}%`,
          top: `${(i * 40) % 100}%`,
          width: 80,
          height: 80,
          background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
          borderRadius: '50%',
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
              fontWeight: 'bold',
            }}>
              WORD SCRAMBLE
            </div>
            <div style={{
              display: 'flex',
              gap: 8,
              marginBottom: 24
            }}>
              {['P', 'L', 'A', 'Y'].map((c, i) => (
                <div key={i} style={{
                  width: 40,
                  height: 48,
                  background: 'linear-gradient(180deg, #fef9c3, #facc15, #ca8a04)',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: 22,
                  color: '#713f12',
                  boxShadow: '0 4px 0 #a16207, inset 0 2px 4px rgba(255,255,255,0.5)',
                }}>
                  {c}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              UNSCRAMBLE THE WORDS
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

      {started && !gameOver && (
        <>
          {/* Stats */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            padding: '0 16px',
            marginBottom: 16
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
                ? '0 0 15px rgba(239,68,68,0.3)'
                : 'inset 0 2px 4px rgba(255,255,255,0.1)',
            }}>
              {time}s
            </div>
            <div style={{
              color: '#fef08a',
              fontWeight: 'bold',
              background: 'linear-gradient(180deg, rgba(202,138,4,0.3), rgba(161,98,7,0.5))',
              padding: '8px 16px',
              borderRadius: 12,
              boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1)',
            }}>
              {score}
            </div>
          </div>

          <div style={{
            color: '#d1fae5',
            fontSize: 14,
            marginBottom: 16,
            background: 'rgba(0,0,0,0.2)',
            padding: '6px 16px',
            borderRadius: 8,
          }}>
            SOLVED: {solved}
          </div>

          {/* Scrambled word */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            marginBottom: 28
          }}>
            {scrambled.split('').map(renderLetter)}
          </div>

          {/* Input */}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 220,
              height: 52,
              textAlign: 'center',
              fontSize: 26,
              fontWeight: 'bold',
              borderRadius: 12,
              border: '4px solid #facc15',
              background: 'linear-gradient(180deg, #ffffff, #f5f5f5)',
              marginBottom: 20,
              textTransform: 'uppercase',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2), inset 0 2px 4px rgba(255,255,255,0.8)',
              color: '#374151',
            }}
            placeholder="GUESS"
            maxLength={word.length}
          />

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 16 }}>
            <button
              onClick={(e) => { e.stopPropagation(); check(); }}
              style={{
                background: 'linear-gradient(180deg, #86efac 0%, #22c55e 50%, #15803d 100%)',
                color: 'white',
                padding: '14px 36px',
                borderRadius: 12,
                fontWeight: 'bold',
                fontSize: 16,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 5px 0 #166534, 0 8px 12px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.3)',
                textShadow: '0 1px 2px rgba(0,0,0,0.3)',
              }}
            >
              SUBMIT
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); skip(); }}
              style={{
                background: 'linear-gradient(180deg, #9ca3af 0%, #6b7280 50%, #4b5563 100%)',
                color: 'white',
                padding: '14px 28px',
                borderRadius: 12,
                fontWeight: 'bold',
                fontSize: 16,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 5px 0 #374151, 0 8px 12px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.2)',
                textShadow: '0 1px 2px rgba(0,0,0,0.3)',
              }}
            >
              SKIP
            </button>
          </div>

          {/* Message */}
          {msg && (
            <div style={{
              marginTop: 20,
              fontSize: 28,
              fontWeight: 'bold',
              color: msg.includes('+') ? '#86efac' : '#fca5a5',
              textShadow: msg.includes('+')
                ? '0 0 15px rgba(134,239,172,0.5)'
                : '0 0 15px rgba(252,165,165,0.5)',
            }}>
              {msg}
            </div>
          )}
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
              TIME'S UP!
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {score}
            </div>
            <div style={{ fontSize: 16, color: '#888', marginBottom: 12 }}>
              Words solved: {solved}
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

export default WordScramble;
