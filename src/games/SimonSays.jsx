import React, { useState, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const SimonSays = ({ isActive }) => {
  const colors = ['red', 'blue', 'green', 'yellow'];

  // Color configurations with gradients
  const colorConfig = {
    red: {
      active: 'radial-gradient(circle at 40% 40%, #fca5a5 0%, #ef4444 40%, #b91c1c 100%)',
      dim: 'radial-gradient(circle at 40% 40%, #7f1d1d 0%, #991b1b 40%, #450a0a 100%)',
      glow: 'rgba(239, 68, 68, 0.6)',
      border: '#ef4444'
    },
    blue: {
      active: 'radial-gradient(circle at 40% 40%, #93c5fd 0%, #3b82f6 40%, #1d4ed8 100%)',
      dim: 'radial-gradient(circle at 40% 40%, #1e3a8a 0%, #1d4ed8 40%, #172554 100%)',
      glow: 'rgba(59, 130, 246, 0.6)',
      border: '#3b82f6'
    },
    green: {
      active: 'radial-gradient(circle at 40% 40%, #86efac 0%, #22c55e 40%, #15803d 100%)',
      dim: 'radial-gradient(circle at 40% 40%, #14532d 0%, #166534 40%, #052e16 100%)',
      glow: 'rgba(34, 197, 94, 0.6)',
      border: '#22c55e'
    },
    yellow: {
      active: 'radial-gradient(circle at 40% 40%, #fef08a 0%, #facc15 40%, #ca8a04 100%)',
      dim: 'radial-gradient(circle at 40% 40%, #713f12 0%, #a16207 40%, #422006 100%)',
      glow: 'rgba(250, 204, 21, 0.6)',
      border: '#facc15'
    }
  };

  const [seq, setSeq] = useState([]);
  const [pSeq, setPSeq] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(null);
  const [over, setOver] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [started, setStarted] = useState(false);
  const playingRef = useRef(false);

  const playTone = (color) => {
    const tones = { red: 261, blue: 329, green: 392, yellow: 523 };
    sounds.simonTone?.(tones[color]) || sounds.tap();
  };

  const play = useCallback(async (s) => {
    playingRef.current = true;
    setPlaying(true);
    await new Promise(r => setTimeout(r, 400));

    for (const c of s) {
      setActive(c);
      playTone(c);
      await new Promise(r => setTimeout(r, 400));
      setActive(null);
      await new Promise(r => setTimeout(r, 200));
    }

    playingRef.current = false;
    setPlaying(false);
  }, []);

  const start = useCallback(() => {
    const c = colors[Math.floor(Math.random() * 4)];
    setSeq([c]);
    setPSeq([]);
    setOver(false);
    setScore(0);
    setStarted(true);
    sounds.start();
    play([c]);
  }, [play]);

  const press = useCallback((c) => {
    if (playingRef.current || over || !started) return;

    const ns = [...pSeq, c];
    setPSeq(ns);
    setActive(c);
    playTone(c);
    setTimeout(() => setActive(null), 150);

    if (seq[ns.length - 1] !== c) {
      setOver(true);
      setBest(b => Math.max(b, score));
      sounds.gameOver();
      return;
    }

    if (ns.length === seq.length) {
      const newScore = score + 1;
      setScore(newScore);
      sounds.collect();

      const nc = colors[Math.floor(Math.random() * 4)];
      const newSeq = [...seq, nc];
      setSeq(newSeq);
      setPSeq([]);
      setTimeout(() => play(newSeq), 800);
    }
  }, [seq, pSeq, over, started, score, play]);

  const handleReset = (e) => {
    e?.stopPropagation?.();
    start();
  };

  // Get button position for 2x2 grid
  const getButtonStyle = (index) => {
    const positions = [
      { borderRadius: '100px 20px 20px 20px' }, // top-left (red)
      { borderRadius: '20px 100px 20px 20px' }, // top-right (blue)
      { borderRadius: '20px 20px 20px 100px' }, // bottom-left (green)
      { borderRadius: '20px 20px 100px 20px' }, // bottom-right (yellow)
    ];
    return positions[index];
  };

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Decorative rings */}
      {[...Array(3)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          width: 300 + i * 80,
          height: 300 + i * 80,
          border: '1px solid rgba(255,255,255,0.03)',
          borderRadius: '50%',
          pointerEvents: 'none',
        }} />
      ))}

      {/* Score display */}
      <div style={{
        display: 'flex',
        gap: 24,
        marginBottom: 20,
      }}>
        <div style={{
          background: 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
          padding: '10px 24px',
          borderRadius: 12,
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
        }}>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, textAlign: 'center' }}>SCORE</div>
          <div style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', textAlign: 'center' }}>{score}</div>
        </div>
        {best > 0 && (
          <div style={{
            background: 'linear-gradient(180deg, rgba(250,204,21,0.2), rgba(250,204,21,0.1))',
            padding: '10px 24px',
            borderRadius: 12,
            border: '1px solid rgba(250,204,21,0.3)',
          }}>
            <div style={{ color: 'rgba(250,204,21,0.7)', fontSize: 10, textAlign: 'center' }}>BEST</div>
            <div style={{ color: '#facc15', fontSize: 24, fontWeight: 'bold', textAlign: 'center' }}>{best}</div>
          </div>
        )}
      </div>

      {/* Simon board - circular arrangement */}
      <div style={{
        position: 'relative',
        width: 260,
        height: 260,
        background: 'linear-gradient(180deg, #1f2937 0%, #111827 100%)',
        borderRadius: '50%',
        padding: 15,
        boxShadow: '0 8px 32px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.1)',
      }}>
        {/* Inner circle decoration */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 70,
          height: 70,
          background: 'linear-gradient(180deg, #374151 0%, #1f2937 100%)',
          borderRadius: '50%',
          boxShadow: '0 4px 12px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10,
        }}>
          <div style={{
            color: '#fff',
            fontSize: 12,
            fontWeight: 'bold',
            textAlign: 'center',
          }}>
            {playing ? 'WATCH' : started && !over ? 'GO!' : 'SIMON'}
          </div>
        </div>

        {/* Color buttons */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 8,
          width: '100%',
          height: '100%',
        }}>
          {colors.map((c, i) => {
            const config = colorConfig[c];
            const isActive = active === c;

            return (
              <div
                key={c}
                onClick={() => press(c)}
                style={{
                  ...getButtonStyle(i),
                  cursor: playing ? 'default' : 'pointer',
                  background: isActive ? config.active : config.dim,
                  boxShadow: isActive
                    ? `0 0 40px ${config.glow}, 0 0 60px ${config.glow}, inset 0 -4px 8px rgba(0,0,0,0.3), inset 0 4px 8px rgba(255,255,255,0.3)`
                    : 'inset 0 -6px 12px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.1)',
                  transform: isActive ? 'scale(0.97)' : 'scale(1)',
                  transition: 'all 0.1s ease-out',
                  border: isActive ? `3px solid ${config.border}` : '3px solid rgba(0,0,0,0.3)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Status message */}
      <div style={{
        marginTop: 20,
        height: 28,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {playing && (
          <div style={{
            color: '#60a5fa',
            fontSize: 14,
            fontWeight: 'bold',
            textShadow: '0 0 10px rgba(96,165,250,0.5)',
            animation: 'pulse 1s ease-in-out infinite',
          }}>
            WATCH THE PATTERN...
          </div>
        )}
        {!playing && started && !over && (
          <div style={{
            color: '#22c55e',
            fontSize: 14,
            fontWeight: 'bold',
            background: 'rgba(34,197,94,0.2)',
            padding: '6px 16px',
            borderRadius: 20,
            border: '1px solid rgba(34,197,94,0.3)',
          }}>
            YOUR TURN ({seq.length - pSeq.length} remaining)
          </div>
        )}
      </div>

      {/* Start overlay */}
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#fff',
              marginBottom: 24,
              textShadow: '0 2px 4px rgba(0,0,0,0.5)',
            }}>
              SIMON SAYS
            </div>

            {/* Mini preview */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 6,
              marginBottom: 24,
              padding: 10,
              background: '#1f2937',
              borderRadius: '50%',
              width: 100,
              height: 100,
            }}>
              {colors.map((c, i) => (
                <div key={c} style={{
                  ...getButtonStyle(i),
                  background: colorConfig[c].dim,
                }} />
              ))}
            </div>

            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              REPEAT THE PATTERN!
            </div>
            <div
              onClick={handleReset}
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
              marginBottom: 16,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              GAME OVER
            </div>
            <div style={{
              fontSize: 48,
              color: '#fff',
              fontWeight: 'bold',
              marginBottom: 8,
            }}>
              {score}
            </div>
            <div style={{ fontSize: 14, color: '#888', marginBottom: 8 }}>
              ROUNDS COMPLETED
            </div>
            {score > 0 && score >= best && (
              <div style={{
                color: '#facc15',
                fontSize: 16,
                marginBottom: 16,
                textShadow: '0 0 10px rgba(250,204,21,0.5)',
              }}>
                NEW BEST!
              </div>
            )}
            <div
              onClick={handleReset}
              style={{
                fontSize: 14,
                marginTop: 12,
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

export default SimonSays;
