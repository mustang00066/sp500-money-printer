import React, { useState, useCallback, useEffect } from 'react';
import { sounds } from '../audio';

const TypingTest = ({ isActive }) => {
  const sentences = [
    'the quick brown fox jumps',
    'hello world program',
    'code is poetry',
    'game on player one',
    'level up your skills',
    'tap tap revolution',
    'pixel perfect gaming'
  ];

  const [text, setText] = useState('');
  const [input, setInput] = useState('');
  const [started, setStarted] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [best, setBest] = useState(0);
  const [errors, setErrors] = useState(0);

  const resetGame = useCallback(() => {
    setText(sentences[Math.floor(Math.random() * sentences.length)]);
    setInput('');
    setGameStarted(false);
    setStartTime(0);
    setWpm(0);
    setAccuracy(100);
    setErrors(0);
    setStarted(true);
    sounds.start();
  }, []);

  const handleInput = (e) => {
    if (!started || input === text) return;

    const val = e.target.value;

    if (!gameStarted) {
      setGameStarted(true);
      setStartTime(Date.now());
    }

    // Count errors
    let errorCount = 0;
    for (let i = 0; i < val.length; i++) {
      if (val[i] !== text[i]) errorCount++;
    }
    setErrors(errorCount);

    // Calculate accuracy
    const acc = val.length > 0 ? Math.round(((val.length - errorCount) / val.length) * 100) : 100;
    setAccuracy(acc);

    setInput(val);

    // Play sound based on correctness
    if (val.length > input.length) {
      if (val[val.length - 1] === text[val.length - 1]) {
        sounds.tap();
      } else {
        sounds.wrong();
      }
    }

    // Check completion
    if (val === text) {
      const time = (Date.now() - startTime) / 1000 / 60;
      const calculatedWpm = Math.round((text.split(' ').length / time));
      setWpm(calculatedWpm);
      setBest(b => Math.max(b, calculatedWpm));
      sounds.levelUp();
    }
  };

  const handleContainerClick = () => {
    if (!started || input === text) {
      resetGame();
    }
  };

  const completed = input === text;

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(135deg, #f97316, #ea580c)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
    >
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#fed7aa', marginBottom: 20 }}>TYPING TEST</div>
            <div style={{
              display: 'flex',
              gap: 4,
              marginBottom: 20
            }}>
              {['T', 'Y', 'P', 'E'].map((c, i) => (
                <div key={i} style={{
                  width: 32,
                  height: 38,
                  background: 'white',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: 18,
                  fontFamily: 'monospace',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}>
                  {c}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              TYPE AS FAST AS YOU CAN
            </div>
            <div style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4' }}>
              TAP TO START
            </div>
            {best > 0 && (
              <div style={{ fontSize: 12, color: '#facc15', marginTop: 12 }}>
                BEST: {best} WPM
              </div>
            )}
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Stats */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            marginBottom: 16
          }}>
            <div style={{
              color: 'white',
              fontWeight: 'bold',
              background: 'rgba(0,0,0,0.3)',
              padding: '4px 12px',
              borderRadius: 4
            }}>
              ACC: {accuracy}%
            </div>
            <div style={{
              color: '#facc15',
              fontWeight: 'bold',
              background: 'rgba(0,0,0,0.3)',
              padding: '4px 12px',
              borderRadius: 4
            }}>
              {completed ? `${wpm} WPM` : 'TYPE!'}
            </div>
          </div>

          {/* Text to type */}
          <div style={{
            background: 'rgba(0,0,0,0.4)',
            padding: 20,
            borderRadius: 12,
            marginBottom: 16,
            width: '100%',
            maxWidth: 320
          }}>
            <div style={{
              fontSize: 22,
              fontFamily: 'monospace',
              lineHeight: 1.6,
              textAlign: 'center'
            }}>
              {text.split('').map((char, i) => {
                let color = 'rgba(255,255,255,0.5)';
                if (i < input.length) {
                  color = input[i] === char ? '#4ade80' : '#ef4444';
                } else if (i === input.length) {
                  color = 'white';
                }
                return (
                  <span key={i} style={{
                    color,
                    textDecoration: i === input.length ? 'underline' : 'none',
                    fontWeight: i === input.length ? 'bold' : 'normal'
                  }}>
                    {char}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Input */}
          <input
            type="text"
            value={input}
            onChange={handleInput}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 320,
              padding: 14,
              fontSize: 20,
              borderRadius: 8,
              border: '3px solid ' + (errors > 0 ? '#ef4444' : '#4ade80'),
              fontFamily: 'monospace',
              background: 'white',
              textAlign: 'center'
            }}
            placeholder="Start typing..."
            disabled={completed}
            autoFocus
          />

          {/* Progress bar */}
          <div style={{
            width: '100%',
            maxWidth: 320,
            height: 8,
            background: 'rgba(0,0,0,0.3)',
            borderRadius: 4,
            marginTop: 16,
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${(input.length / text.length) * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #4ade80, #22c55e)',
              transition: 'width 0.1s'
            }} />
          </div>
        </>
      )}

      {/* Completed overlay */}
      {completed && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#22c55e', marginBottom: 8 }}>COMPLETE!</div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8 }}>
              {wpm}
            </div>
            <div style={{ fontSize: 16, color: '#facc15', marginBottom: 8 }}>
              WORDS PER MINUTE
            </div>
            <div style={{ fontSize: 14, color: '#888', marginBottom: 8 }}>
              Accuracy: {accuracy}%
            </div>
            {wpm >= best && (
              <div style={{ color: '#facc15', fontSize: 14, marginBottom: 8 }}>NEW BEST!</div>
            )}
            <div style={{ fontSize: 10, marginTop: 12, color: '#888', padding: '8px 16px', border: '1px solid #888' }}>
              TAP TO PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TypingTest;
