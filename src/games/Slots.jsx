import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const Slots = ({ isActive }) => {
  // Symbol configurations with gradients
  const symbols = [
    { name: 'cherry', color: '#ef4444', light: '#fca5a5', dark: '#b91c1c' },
    { name: 'lemon', color: '#facc15', light: '#fef08a', dark: '#ca8a04' },
    { name: 'orange', color: '#f97316', light: '#fdba74', dark: '#c2410c' },
    { name: 'grape', color: '#8b5cf6', light: '#c4b5fd', dark: '#6d28d9' },
    { name: 'star', color: '#fbbf24', light: '#fef3c7', dark: '#d97706' },
    { name: 'seven', color: '#dc2626', light: '#fca5a5', dark: '#991b1b' }
  ];

  const [reels, setReels] = useState([0, 0, 0]);
  const [spinning, setSpinning] = useState(false);
  const [coins, setCoins] = useState(100);
  const [msg, setMsg] = useState('');
  const [started, setStarted] = useState(false);
  const [winAmount, setWinAmount] = useState(0);

  const resetGame = useCallback(() => {
    setReels([0, 0, 0]);
    setCoins(100);
    setMsg('');
    setWinAmount(0);
    setStarted(true);
    sounds.start();
  }, []);

  const spin = () => {
    if (coins < 10 || spinning) return;
    setCoins(c => c - 10);
    setSpinning(true);
    setMsg('');
    setWinAmount(0);
    sounds.tap();

    let n = 0;
    const int = setInterval(() => {
      setReels([
        Math.floor(Math.random() * 6),
        Math.floor(Math.random() * 6),
        Math.floor(Math.random() * 6)
      ]);
      n++;

      if (n > 20) {
        clearInterval(int);
        setSpinning(false);

        const f = [
          Math.floor(Math.random() * 6),
          Math.floor(Math.random() * 6),
          Math.floor(Math.random() * 6)
        ];
        setReels(f);

        if (f[0] === f[1] && f[1] === f[2]) {
          if (f[0] === 5) {
            setCoins(c => c + 500);
            setWinAmount(500);
            setMsg('JACKPOT!');
            sounds.levelUp();
          } else {
            setCoins(c => c + 100);
            setWinAmount(100);
            setMsg('TRIPLE!');
            sounds.collect();
          }
        } else if (f[0] === f[1] || f[1] === f[2] || f[0] === f[2]) {
          setCoins(c => c + 20);
          setWinAmount(20);
          setMsg('MATCH!');
          sounds.collect();
        }
      }
    }, 80);
  };

  // Render 3D symbol
  const renderSymbol = (index) => {
    const sym = symbols[index];

    const renderShape = () => {
      switch (sym.name) {
        case 'cherry':
          return (
            <div style={{ position: 'relative', width: 50, height: 50 }}>
              {/* Stem */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 4,
                height: 20,
                background: 'linear-gradient(90deg, #16a34a, #22c55e, #16a34a)',
                borderRadius: 2,
              }} />
              {/* Left cherry */}
              <div style={{
                position: 'absolute',
                bottom: 4,
                left: 4,
                width: 22,
                height: 22,
                background: `radial-gradient(circle at 35% 35%, ${sym.light} 0%, ${sym.color} 50%, ${sym.dark} 100%)`,
                borderRadius: '50%',
                boxShadow: `0 2px 8px ${sym.color}`,
              }}>
                <div style={{
                  position: 'absolute',
                  top: 4,
                  left: 5,
                  width: 6,
                  height: 4,
                  background: 'rgba(255,255,255,0.5)',
                  borderRadius: '50%',
                }} />
              </div>
              {/* Right cherry */}
              <div style={{
                position: 'absolute',
                bottom: 4,
                right: 4,
                width: 22,
                height: 22,
                background: `radial-gradient(circle at 35% 35%, ${sym.light} 0%, ${sym.color} 50%, ${sym.dark} 100%)`,
                borderRadius: '50%',
                boxShadow: `0 2px 8px ${sym.color}`,
              }}>
                <div style={{
                  position: 'absolute',
                  top: 4,
                  left: 5,
                  width: 6,
                  height: 4,
                  background: 'rgba(255,255,255,0.5)',
                  borderRadius: '50%',
                }} />
              </div>
            </div>
          );
        case 'lemon':
          return (
            <div style={{
              width: 44,
              height: 36,
              background: `radial-gradient(ellipse at 40% 40%, ${sym.light} 0%, ${sym.color} 50%, ${sym.dark} 100%)`,
              borderRadius: '45% 55% 55% 45% / 50% 50% 50% 50%',
              boxShadow: `0 2px 8px ${sym.color}, inset 2px 2px 4px rgba(255,255,255,0.4)`,
            }}>
              <div style={{
                position: 'absolute',
                top: 6,
                left: 8,
                width: 12,
                height: 6,
                background: 'rgba(255,255,255,0.4)',
                borderRadius: '50%',
                transform: 'rotate(-20deg)',
              }} />
            </div>
          );
        case 'orange':
          return (
            <div style={{
              width: 42,
              height: 42,
              background: `radial-gradient(circle at 35% 35%, ${sym.light} 0%, ${sym.color} 50%, ${sym.dark} 100%)`,
              borderRadius: '50%',
              boxShadow: `0 2px 8px ${sym.color}`,
              position: 'relative',
            }}>
              {/* Leaf */}
              <div style={{
                position: 'absolute',
                top: -6,
                left: '50%',
                transform: 'translateX(-50%) rotate(-15deg)',
                width: 10,
                height: 8,
                background: 'linear-gradient(135deg, #86efac, #22c55e)',
                borderRadius: '50% 50% 50% 50% / 80% 80% 20% 20%',
              }} />
              <div style={{
                position: 'absolute',
                top: 6,
                left: 8,
                width: 10,
                height: 6,
                background: 'rgba(255,255,255,0.4)',
                borderRadius: '50%',
              }} />
            </div>
          );
        case 'grape':
          return (
            <div style={{ position: 'relative', width: 44, height: 48 }}>
              {/* Grape bunch */}
              {[[0, 8], [14, 8], [28, 8], [7, 20], [21, 20], [14, 32]].map(([x, y], i) => (
                <div key={i} style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 16,
                  height: 16,
                  background: `radial-gradient(circle at 35% 35%, ${sym.light} 0%, ${sym.color} 50%, ${sym.dark} 100%)`,
                  borderRadius: '50%',
                  boxShadow: `0 1px 3px ${sym.dark}`,
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 2,
                    left: 3,
                    width: 4,
                    height: 3,
                    background: 'rgba(255,255,255,0.4)',
                    borderRadius: '50%',
                  }} />
                </div>
              ))}
              {/* Stem */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 20,
                width: 4,
                height: 10,
                background: 'linear-gradient(90deg, #16a34a, #22c55e)',
                borderRadius: 2,
              }} />
            </div>
          );
        case 'star':
          return (
            <div style={{
              width: 46,
              height: 46,
              background: `radial-gradient(ellipse at 35% 35%, ${sym.light}, ${sym.color}, ${sym.dark})`,
              clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
              boxShadow: `0 0 15px ${sym.color}`,
            }} />
          );
        case 'seven':
          return (
            <div style={{
              width: 36,
              height: 46,
              background: `linear-gradient(135deg, ${sym.light} 0%, ${sym.color} 50%, ${sym.dark} 100%)`,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 0 20px ${sym.color}, 0 4px 8px rgba(0,0,0,0.3)`,
              border: '3px solid #fbbf24',
            }}>
              <span style={{
                color: '#fef3c7',
                fontSize: 32,
                fontWeight: 'bold',
                textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
              }}>7</span>
            </div>
          );
        default:
          return null;
      }
    };

    return (
      <div style={{
        width: 70,
        height: 70,
        background: 'linear-gradient(180deg, #ffffff, #f3f4f6)',
        borderRadius: 12,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.8), inset 0 -2px 4px rgba(0,0,0,0.1), 0 4px 8px rgba(0,0,0,0.2)',
      }}>
        {renderShape()}
      </div>
    );
  };

  const handleContainerClick = () => {
    if (!started || coins <= 0) {
      resetGame();
    }
  };

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #7c2d12 0%, #9a3412 30%, #c2410c 70%, #9a3412 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Decorative lights */}
      {[...Array(20)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 37) % 100}%`,
          top: `${(i * 61) % 100}%`,
          width: 8,
          height: 8,
          background: spinning
            ? `radial-gradient(circle, ${['#ef4444', '#22c55e', '#facc15', '#3b82f6'][i % 4]}, transparent)`
            : 'radial-gradient(circle, #facc15, transparent)',
          borderRadius: '50%',
          opacity: 0.6,
        }} />
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 36,
              color: '#facc15',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(250,204,21,0.5)',
              fontWeight: 'bold',
            }}>
              SLOTS
            </div>
            <div style={{
              display: 'flex',
              gap: 12,
              marginBottom: 24
            }}>
              {[0, 4, 5].map(i => (
                <div key={i} style={{ transform: 'scale(0.7)' }}>
                  {renderSymbol(i)}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              MATCH 3 TO WIN BIG!
            </div>
            <div style={{
              fontSize: 16,
              color: '#22c55e',
              padding: '14px 28px',
              border: '2px solid #22c55e',
              borderRadius: 8,
              boxShadow: '0 0 20px rgba(34,197,94,0.3)',
            }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Coins display */}
          <div style={{
            background: 'linear-gradient(180deg, #fbbf24, #f59e0b)',
            padding: '12px 32px',
            borderRadius: 12,
            marginBottom: 24,
            boxShadow: '0 4px 12px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.3)',
            border: '3px solid #d97706',
          }}>
            <div style={{
              color: '#78350f',
              fontSize: 24,
              fontWeight: 'bold',
              textShadow: '1px 1px 2px rgba(255,255,255,0.3)',
            }}>
              COINS: {coins}
            </div>
          </div>

          {/* Slot machine */}
          <div style={{
            background: 'linear-gradient(180deg, #374151 0%, #1f2937 50%, #111827 100%)',
            padding: 24,
            borderRadius: 20,
            marginBottom: 24,
            border: '6px solid #fbbf24',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.1)',
          }}>
            {/* Top decoration */}
            <div style={{
              textAlign: 'center',
              marginBottom: 16,
              color: '#fbbf24',
              fontSize: 20,
              fontWeight: 'bold',
              textShadow: '0 0 10px #fbbf24',
            }}>
              SPIN TO WIN
            </div>

            {/* Reels */}
            <div style={{
              display: 'flex',
              gap: 12,
              padding: 12,
              background: 'linear-gradient(180deg, #1f2937, #111827)',
              borderRadius: 12,
              border: '3px solid #374151',
            }}>
              {reels.map((s, i) => (
                <div key={i} style={{
                  transform: spinning ? `translateY(${Math.sin(Date.now() / 50 + i) * 3}px)` : 'translateY(0)',
                }}>
                  {renderSymbol(s)}
                </div>
              ))}
            </div>
          </div>

          {/* Win message */}
          {msg && (
            <div style={{
              fontSize: 36,
              fontWeight: 'bold',
              color: msg === 'JACKPOT!' ? '#facc15' : '#22c55e',
              marginBottom: 8,
              textShadow: `0 0 20px ${msg === 'JACKPOT!' ? 'rgba(250,204,21,0.8)' : 'rgba(34,197,94,0.5)'}`,
              animation: 'pulse 0.5s ease-in-out',
            }}>
              {msg}
            </div>
          )}
          {winAmount > 0 && (
            <div style={{
              fontSize: 24,
              color: '#22c55e',
              marginBottom: 20,
              textShadow: '0 0 10px rgba(34,197,94,0.5)',
            }}>
              +{winAmount} COINS!
            </div>
          )}

          {/* Spin button */}
          <button
            onClick={(e) => { e.stopPropagation(); spin(); }}
            disabled={spinning || coins < 10}
            style={{
              padding: '18px 60px',
              borderRadius: 16,
              fontWeight: 'bold',
              fontSize: 22,
              border: 'none',
              cursor: spinning || coins < 10 ? 'not-allowed' : 'pointer',
              background: spinning || coins < 10
                ? 'linear-gradient(180deg, #6b7280, #4b5563)'
                : 'linear-gradient(180deg, #22c55e, #16a34a)',
              color: 'white',
              boxShadow: spinning || coins < 10
                ? 'none'
                : '0 6px 0 #15803d, 0 8px 16px rgba(0,0,0,0.3)',
              transform: spinning ? 'translateY(0)' : 'translateY(-2px)',
              transition: 'all 0.1s',
            }}
          >
            {spinning ? 'SPINNING...' : 'SPIN (10)'}
          </button>

          {/* Broke overlay */}
          {coins <= 0 && !spinning && (
            <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
              <div className="overlay-content">
                <div style={{
                  fontSize: 32,
                  color: '#ef4444',
                  marginBottom: 12,
                  textShadow: '0 0 20px rgba(239,68,68,0.5)',
                }}>
                  BROKE!
                </div>
                <div style={{ fontSize: 14, color: '#888', marginBottom: 20 }}>
                  You ran out of coins
                </div>
                <div style={{
                  fontSize: 14,
                  color: '#60a5fa',
                  padding: '12px 24px',
                  border: '2px solid #60a5fa',
                  borderRadius: 8,
                }}>
                  TAP TO RESTART
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Slots;
