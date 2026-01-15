import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const Hangman = ({ isActive }) => {
  const words = ['PIXEL', 'GAME', 'JUMP', 'SCORE', 'LEVEL', 'POWER', 'SPEED', 'BLAST', 'CRASH', 'SWIFT'];

  const [word, setWord] = useState('');
  const [guessed, setGuessed] = useState(new Set());
  const [wrong, setWrong] = useState(0);
  const [started, setStarted] = useState(false);
  const [wins, setWins] = useState(0);

  const resetGame = useCallback(() => {
    setWord(words[Math.floor(Math.random() * words.length)]);
    setGuessed(new Set());
    setWrong(0);
    setStarted(true);
    sounds.start();
  }, []);

  const guess = (letter) => {
    if (guessed.has(letter) || !started) return;

    setGuessed(new Set([...guessed, letter]));

    if (!word.includes(letter)) {
      setWrong(w => w + 1);
      sounds.wrong();
      if (wrong + 1 >= 6) {
        sounds.gameOver();
      }
    } else {
      sounds.collect();
      // Check if won
      const newGuessed = new Set([...guessed, letter]);
      if (word.split('').every(l => newGuessed.has(l))) {
        setWins(w => w + 1);
        sounds.levelUp();
      }
    }
  };

  const won = word && word.split('').every(l => guessed.has(l));
  const lost = wrong >= 6;

  const handleContainerClick = () => {
    if (!started || won || lost) {
      resetGame();
    }
  };

  // Hangman figure parts with 3D styling
  const hangmanParts = [
    // Head
    <g key="head">
      <defs>
        <radialGradient id="headGrad" cx="40%" cy="40%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>
      <circle cx="175" cy="130" r="25" fill="url(#headGrad)" stroke="#b45309" strokeWidth="2" />
      <circle cx="167" cy="125" r="4" fill="#1f2937" />
      <circle cx="183" cy="125" r="4" fill="#1f2937" />
      <path d="M168 138 Q175 144 182 138" stroke="#1f2937" strokeWidth="2" fill="none" />
    </g>,
    // Body
    <line key="body" x1="175" y1="155" x2="175" y2="220" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />,
    // Left arm
    <line key="larm" x1="175" y1="175" x2="145" y2="200" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />,
    // Right arm
    <line key="rarm" x1="175" y1="175" x2="205" y2="200" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />,
    // Left leg
    <line key="lleg" x1="175" y1="220" x2="150" y2="260" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />,
    // Right leg
    <line key="rleg" x1="175" y1="220" x2="200" y2="260" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />
  ];

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #581c87 0%, #7c3aed 50%, #a855f7 100%)',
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
          width: 80,
          height: 80,
          background: 'radial-gradient(circle, rgba(192,132,252,0.15) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#c084fc',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(192,132,252,0.5)',
              fontWeight: 'bold',
            }}>
              HANGMAN
            </div>
            <svg width="100" height="100" viewBox="120 80 110 200">
              {/* Gallows */}
              <line x1="130" y1="280" x2="220" y2="280" stroke="#888" strokeWidth="4" />
              <line x1="150" y1="280" x2="150" y2="80" stroke="#888" strokeWidth="4" />
              <line x1="150" y1="80" x2="200" y2="80" stroke="#888" strokeWidth="4" />
              <line x1="200" y1="80" x2="200" y2="105" stroke="#888" strokeWidth="4" />
              {/* Full hangman preview */}
              <circle cx="200" cy="125" r="20" stroke="#c084fc" strokeWidth="3" fill="none" />
              <line x1="200" y1="145" x2="200" y2="195" stroke="#c084fc" strokeWidth="3" />
              <line x1="200" y1="160" x2="175" y2="180" stroke="#c084fc" strokeWidth="3" />
              <line x1="200" y1="160" x2="225" y2="180" stroke="#c084fc" strokeWidth="3" />
              <line x1="200" y1="195" x2="180" y2="230" stroke="#c084fc" strokeWidth="3" />
              <line x1="200" y1="195" x2="220" y2="230" stroke="#c084fc" strokeWidth="3" />
            </svg>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              GUESS THE WORD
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
            {wins > 0 && (
              <div style={{ fontSize: 14, color: '#facc15', marginTop: 16 }}>
                WINS: {wins}
              </div>
            )}
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Hangman drawing */}
          <svg width="200" height="180" viewBox="100 60 150 240" style={{ marginBottom: 12 }}>
            {/* Gallows with 3D effect */}
            <defs>
              <linearGradient id="woodGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#78350f" />
                <stop offset="50%" stopColor="#a16207" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
            </defs>
            <line x1="110" y1="280" x2="200" y2="280" stroke="url(#woodGrad)" strokeWidth="8" />
            <line x1="130" y1="280" x2="130" y2="80" stroke="url(#woodGrad)" strokeWidth="6" />
            <line x1="130" y1="80" x2="175" y2="80" stroke="url(#woodGrad)" strokeWidth="6" />
            <line x1="175" y1="80" x2="175" y2="105" stroke="#fef08a" strokeWidth="3" />
            {/* Hangman parts based on wrong guesses */}
            {hangmanParts.slice(0, wrong)}
          </svg>

          {/* Word display */}
          <div style={{
            display: 'flex',
            gap: 8,
            marginBottom: 20,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
            padding: '16px 24px',
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          }}>
            {word.split('').map((l, i) => (
              <div key={i} style={{
                width: 36,
                height: 48,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 26,
                fontWeight: 'bold',
                color: 'white',
                background: guessed.has(l)
                  ? 'linear-gradient(180deg, rgba(192,132,252,0.3), rgba(168,85,247,0.5))'
                  : 'transparent',
                borderBottom: '4px solid #c084fc',
                borderRadius: guessed.has(l) ? '6px 6px 0 0' : 0,
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
              }}>
                {guessed.has(l) ? l : ''}
              </div>
            ))}
          </div>

          {/* Wrong count */}
          <div style={{
            color: wrong >= 4 ? '#fca5a5' : '#e9d5ff',
            marginBottom: 16,
            fontWeight: 'bold',
            fontSize: 14,
            background: wrong >= 4
              ? 'linear-gradient(180deg, rgba(185,28,28,0.3), rgba(127,29,29,0.5))'
              : 'rgba(0,0,0,0.3)',
            padding: '8px 16px',
            borderRadius: 8,
            boxShadow: wrong >= 4 ? '0 0 10px rgba(239,68,68,0.3)' : 'none',
          }}>
            WRONG: {wrong}/6
          </div>

          {/* Keyboard */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 5,
            maxWidth: 320
          }}>
            {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => (
              <button
                key={l}
                onClick={(e) => { e.stopPropagation(); guess(l); }}
                disabled={guessed.has(l) || won || lost}
                style={{
                  width: 36,
                  height: 44,
                  fontWeight: 'bold',
                  fontSize: 16,
                  border: 'none',
                  borderRadius: 8,
                  cursor: guessed.has(l) ? 'not-allowed' : 'pointer',
                  background: guessed.has(l)
                    ? (word.includes(l)
                      ? 'linear-gradient(180deg, #86efac 0%, #22c55e 50%, #15803d 100%)'
                      : 'linear-gradient(180deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)')
                    : 'linear-gradient(180deg, #ffffff 0%, #f0f0f0 50%, #e0e0e0 100%)',
                  color: guessed.has(l) ? 'white' : '#374151',
                  boxShadow: guessed.has(l)
                    ? (word.includes(l)
                      ? '0 0 10px rgba(34,197,94,0.5)'
                      : '0 0 10px rgba(239,68,68,0.5)')
                    : '0 4px 0 #9ca3af, 0 6px 8px rgba(0,0,0,0.2)',
                  textShadow: guessed.has(l) ? '0 1px 2px rgba(0,0,0,0.3)' : 'none',
                  transition: 'all 0.15s'
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Win overlay */}
      {won && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#22c55e',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
              fontWeight: 'bold',
            }}>
              YOU WIN!
            </div>
            <div style={{
              fontSize: 24,
              marginBottom: 12,
              color: '#c084fc',
              letterSpacing: 8,
              textShadow: '0 0 10px rgba(192,132,252,0.5)',
            }}>
              {word}
            </div>
            <div style={{
              fontSize: 16,
              color: '#facc15',
              textShadow: '0 0 10px rgba(250,204,21,0.5)',
            }}>
              WINS: {wins}
            </div>
            <div style={{
              fontSize: 14,
              marginTop: 20,
              color: '#60a5fa',
              padding: '12px 24px',
              border: '2px solid #60a5fa',
              borderRadius: 8,
            }}>
              TAP TO PLAY AGAIN
            </div>
          </div>
        </div>
      )}

      {/* Lose overlay */}
      {lost && (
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
            <div style={{ fontSize: 14, color: '#9ca3af', marginBottom: 8 }}>
              Word was:
            </div>
            <div style={{
              fontSize: 24,
              marginBottom: 12,
              color: '#fca5a5',
              letterSpacing: 6,
            }}>
              {word}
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

export default Hangman;
