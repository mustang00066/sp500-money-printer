import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const WhackMole = ({ isActive }) => {
  const [moles, setMoles] = useState(Array(9).fill({ up: false, hit: false }));
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [active, setActive] = useState(false);
  const [combo, setCombo] = useState(0);

  const resetGame = useCallback(() => {
    setMoles(Array(9).fill({ up: false, hit: false }));
    setScore(0);
    setTime(30);
    setActive(true);
    setCombo(0);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || !active) return;

    const moleInterval = setInterval(() => {
      setMoles(m => {
        const n = [...m];
        const i = Math.floor(Math.random() * 9);
        n[i] = { up: true, hit: false };
        setTimeout(() => setMoles(x => {
          const y = [...x];
          if (!y[i].hit) {
            setCombo(0); // Reset combo on miss
          }
          y[i] = { up: false, hit: false };
          return y;
        }), 800);
        return n;
      });
    }, 1000);

    const timeInterval = setInterval(() => {
      setTime(t => {
        if (t <= 1) {
          setActive(false);
          sounds.gameOver();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      clearInterval(moleInterval);
      clearInterval(timeInterval);
    };
  }, [isActive, active]);

  const whack = (i) => {
    if (!active) {
      if (time === 0) {
        resetGame();
      }
      return;
    }
    if (moles[i].up && !moles[i].hit) {
      const newCombo = combo + 1;
      setCombo(newCombo);
      const points = 10 * Math.min(newCombo, 5);
      setScore(s => s + points);
      sounds.whack();
      setMoles(m => {
        const n = [...m];
        n[i] = { up: true, hit: true };
        return n;
      });
    }
  };

  // Render a cute mole
  const renderMole = (moleState, index) => {
    const { up, hit } = moleState;

    return (
      <div
        key={index}
        onClick={() => whack(index)}
        style={{
          width: 80,
          height: 80,
          position: 'relative',
          cursor: 'pointer',
        }}
      >
        {/* Hole base (dark) */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 5,
          width: 70,
          height: 35,
          background: 'radial-gradient(ellipse at 50% 50%, #1a0a00 0%, #2d1a0f 70%, #3d2515 100%)',
          borderRadius: '50%',
          boxShadow: 'inset 0 5px 15px rgba(0,0,0,0.8)',
          zIndex: 1,
        }} />

        {/* Mole container */}
        <div style={{
          position: 'absolute',
          bottom: 10,
          left: '50%',
          transform: `translateX(-50%) translateY(${up ? '0' : '60px'})`,
          transition: 'transform 0.15s ease-out',
          zIndex: up ? 2 : 0,
        }}>
          {/* Mole body */}
          <div style={{
            width: 50,
            height: 45,
            background: hit
              ? 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)'
              : 'linear-gradient(180deg, #8B6914 0%, #6B4F0A 50%, #5A4208 100%)',
            borderRadius: '50% 50% 40% 40%',
            position: 'relative',
            boxShadow: `
              inset -5px -5px 15px rgba(0,0,0,0.3),
              inset 5px 5px 10px rgba(255,255,255,0.1),
              0 4px 8px rgba(0,0,0,0.4)
            `,
          }}>
            {/* Fur texture */}
            <div style={{
              position: 'absolute',
              inset: 2,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 50%)',
              borderRadius: 'inherit',
            }} />

            {/* Eyes */}
            {!hit && (
              <>
                <div style={{
                  position: 'absolute',
                  top: 12,
                  left: 10,
                  width: 10,
                  height: 12,
                  background: 'white',
                  borderRadius: '50%',
                  boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.2)',
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 3,
                    left: 3,
                    width: 5,
                    height: 6,
                    background: '#222',
                    borderRadius: '50%',
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: 1,
                      left: 1,
                      width: 2,
                      height: 2,
                      background: 'white',
                      borderRadius: '50%',
                    }} />
                  </div>
                </div>
                <div style={{
                  position: 'absolute',
                  top: 12,
                  right: 10,
                  width: 10,
                  height: 12,
                  background: 'white',
                  borderRadius: '50%',
                  boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.2)',
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 3,
                    left: 3,
                    width: 5,
                    height: 6,
                    background: '#222',
                    borderRadius: '50%',
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: 1,
                      left: 1,
                      width: 2,
                      height: 2,
                      background: 'white',
                      borderRadius: '50%',
                    }} />
                  </div>
                </div>
              </>
            )}

            {/* Hit stars */}
            {hit && (
              <>
                <div style={{
                  position: 'absolute',
                  top: 8,
                  left: 8,
                  fontSize: 14,
                }}>&#10026;</div>
                <div style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  fontSize: 14,
                }}>&#10026;</div>
              </>
            )}

            {/* Nose */}
            <div style={{
              position: 'absolute',
              top: 22,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 12,
              height: 8,
              background: hit ? '#7f1d1d' : 'linear-gradient(180deg, #FF6B6B, #E55555)',
              borderRadius: '40% 40% 50% 50%',
              boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
            }} />

            {/* Cheeks */}
            {!hit && (
              <>
                <div style={{
                  position: 'absolute',
                  top: 24,
                  left: 2,
                  width: 10,
                  height: 6,
                  background: 'rgba(255,150,150,0.5)',
                  borderRadius: '50%',
                }} />
                <div style={{
                  position: 'absolute',
                  top: 24,
                  right: 2,
                  width: 10,
                  height: 6,
                  background: 'rgba(255,150,150,0.5)',
                  borderRadius: '50%',
                }} />
              </>
            )}

            {/* Teeth */}
            <div style={{
              position: 'absolute',
              top: 32,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              gap: 1,
            }}>
              <div style={{
                width: 6,
                height: 6,
                background: 'white',
                borderRadius: '0 0 2px 2px',
              }} />
              <div style={{
                width: 6,
                height: 6,
                background: 'white',
                borderRadius: '0 0 2px 2px',
              }} />
            </div>
          </div>
        </div>

        {/* Grass tufts around hole */}
        <div style={{
          position: 'absolute',
          bottom: 25,
          left: 0,
          width: 15,
          height: 20,
          background: 'linear-gradient(180deg, #22c55e, #16a34a)',
          clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
          transform: 'rotate(-15deg)',
          zIndex: 3,
        }} />
        <div style={{
          position: 'absolute',
          bottom: 25,
          right: 0,
          width: 15,
          height: 20,
          background: 'linear-gradient(180deg, #22c55e, #16a34a)',
          clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
          transform: 'rotate(15deg)',
          zIndex: 3,
        }} />
      </div>
    );
  };

  return (
    <div className="game-container" style={{
      background: 'linear-gradient(180deg, #87CEEB 0%, #22c55e 40%, #16a34a 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    }}>
      {/* Background decorations */}
      <div style={{
        position: 'absolute',
        top: 20,
        right: 20,
        width: 50,
        height: 50,
        background: 'radial-gradient(circle, #fef08a 0%, #facc15 50%, transparent 70%)',
        borderRadius: '50%',
        boxShadow: '0 0 40px #facc15',
      }} />

      {/* HUD */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        width: '100%',
        padding: '0 16px',
        marginBottom: 20,
        zIndex: 10,
      }}>
        <div style={{
          background: 'rgba(0,0,0,0.6)',
          padding: '8px 16px',
          borderRadius: 20,
          color: '#fbbf24',
          fontSize: 16,
          fontWeight: 'bold',
        }}>
          {score}
        </div>
        <div style={{
          background: 'rgba(0,0,0,0.6)',
          padding: '8px 16px',
          borderRadius: 20,
          color: time <= 10 ? '#ef4444' : '#fff',
          fontSize: 16,
          fontWeight: 'bold',
        }}>
          {time}s
        </div>
      </div>

      {/* Combo indicator */}
      {combo >= 2 && (
        <div style={{
          position: 'absolute',
          top: 70,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'linear-gradient(180deg, #fbbf24, #f59e0b)',
          padding: '4px 12px',
          borderRadius: 15,
          color: '#fff',
          fontSize: 12,
          fontWeight: 'bold',
          boxShadow: '0 0 15px rgba(251,191,36,0.5)',
          zIndex: 10,
        }}>
          {combo}x COMBO!
        </div>
      )}

      {/* Game grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 8,
        padding: 16,
        background: 'rgba(0,0,0,0.1)',
        borderRadius: 16,
      }}>
        {moles.map((mole, i) => renderMole(mole, i))}
      </div>

      {/* Instructions */}
      {active && (
        <div style={{
          marginTop: 20,
          color: 'rgba(255,255,255,0.6)',
          fontSize: 11,
          zIndex: 10,
        }}>
          TAP THE MOLES!
        </div>
      )}

      {!active && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            {time === 0 ? (
              <>
                <div style={{ fontSize: 28, marginBottom: 12, color: '#facc15' }}>
                  TIME UP!
                </div>
                <div style={{ color: '#fff', fontSize: 20, marginBottom: 16 }}>
                  SCORE: {score}
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 24, color: '#16a34a', marginBottom: 24 }}>
                  WHACK-A-MOLE
                </div>
                {/* Preview mole */}
                <div style={{
                  width: 60,
                  height: 55,
                  background: 'linear-gradient(180deg, #8B6914, #5A4208)',
                  borderRadius: '50% 50% 40% 40%',
                  margin: '0 auto 20px',
                  position: 'relative',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 15,
                    left: 12,
                    width: 12,
                    height: 14,
                    background: 'white',
                    borderRadius: '50%',
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: 4,
                      left: 4,
                      width: 6,
                      height: 7,
                      background: '#222',
                      borderRadius: '50%',
                    }} />
                  </div>
                  <div style={{
                    position: 'absolute',
                    top: 15,
                    right: 12,
                    width: 12,
                    height: 14,
                    background: 'white',
                    borderRadius: '50%',
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: 4,
                      left: 4,
                      width: 6,
                      height: 7,
                      background: '#222',
                      borderRadius: '50%',
                    }} />
                  </div>
                  <div style={{
                    position: 'absolute',
                    top: 28,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 14,
                    height: 10,
                    background: '#FF6B6B',
                    borderRadius: '40% 40% 50% 50%',
                  }} />
                </div>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
                  TAP THE MOLES BEFORE THEY HIDE!
                </div>
              </>
            )}
            <div
              onClick={resetGame}
              style={{
                background: 'linear-gradient(180deg, #facc15, #f59e0b)',
                color: '#1a1a1a',
                padding: '12px 28px',
                borderRadius: 25,
                fontSize: 14,
                fontWeight: 'bold',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(250,204,21,0.4)',
              }}
            >
              {time === 0 ? 'PLAY AGAIN' : 'START'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WhackMole;
