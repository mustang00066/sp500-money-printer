import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const MemoryMatch = ({ isActive }) => {
  const symbols = [
    { color: '#ef4444', lightColor: '#fca5a5', darkColor: '#b91c1c', shape: 'heart' },
    { color: '#22c55e', lightColor: '#86efac', darkColor: '#15803d', shape: 'clover' },
    { color: '#3b82f6', lightColor: '#93c5fd', darkColor: '#1d4ed8', shape: 'diamond' },
    { color: '#facc15', lightColor: '#fef08a', darkColor: '#ca8a04', shape: 'star' },
    { color: '#a855f7', lightColor: '#d8b4fe', darkColor: '#7e22ce', shape: 'moon' },
    { color: '#f97316', lightColor: '#fdba74', darkColor: '#c2410c', shape: 'sun' },
    { color: '#06b6d4', lightColor: '#67e8f9', darkColor: '#0891b2', shape: 'drop' },
    { color: '#ec4899', lightColor: '#f9a8d4', darkColor: '#be185d', shape: 'flower' },
  ];

  const initCards = useCallback(() => {
    const pairs = [...symbols, ...symbols];
    return pairs
      .sort(() => Math.random() - 0.5)
      .map((s, i) => ({ id: i, ...s, flipped: false, matched: false }));
  }, []);

  const [cards, setCards] = useState(() => initCards());
  const [selected, setSelected] = useState([]);
  const [moves, setMoves] = useState(0);
  const [started, setStarted] = useState(false);

  const resetGame = useCallback(() => {
    setCards(initCards());
    setSelected([]);
    setMoves(0);
    setStarted(true);
    sounds.start();
  }, [initCards]);

  const flip = (id) => {
    if (!started) {
      resetGame();
      return;
    }
    if (selected.length >= 2) return;
    const card = cards.find(x => x.id === id);
    if (card.flipped || card.matched) return;

    sounds.flip();
    setCards(cards.map(x => x.id === id ? { ...x, flipped: true } : x));
    setSelected([...selected, id]);
  };

  useEffect(() => {
    if (selected.length === 2) {
      setMoves(m => m + 1);
      const [a, b] = selected;
      const c1 = cards.find(x => x.id === a);
      const c2 = cards.find(x => x.id === b);

      if (c1.color === c2.color && c1.shape === c2.shape) {
        sounds.match();
        setTimeout(() => {
          setCards(cards.map(x =>
            x.id === a || x.id === b ? { ...x, matched: true } : x
          ));
          setSelected([]);
          if (cards.filter(c => !c.matched).length === 2) {
            sounds.victory();
          }
        }, 300);
      } else {
        sounds.wrong();
        setTimeout(() => {
          setCards(cards.map(x =>
            x.id === a || x.id === b ? { ...x, flipped: false } : x
          ));
          setSelected([]);
        }, 800);
      }
    }
  }, [selected, cards]);

  // Render realistic 3D shapes
  const renderShape = (shape, color, lightColor, darkColor, size = 28) => {
    const shapeStyles = {
      base: {
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }
    };

    switch (shape) {
      case 'heart':
        return (
          <div style={shapeStyles.base}>
            <svg width={size} height={size} viewBox="0 0 24 24">
              <defs>
                <linearGradient id={`heart-${color}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={lightColor} />
                  <stop offset="50%" stopColor={color} />
                  <stop offset="100%" stopColor={darkColor} />
                </linearGradient>
              </defs>
              <path fill={`url(#heart-${color})`} d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
          </div>
        );
      case 'star':
        return (
          <div style={{
            ...shapeStyles.base,
            background: `radial-gradient(ellipse at 30% 30%, ${lightColor}, ${color}, ${darkColor})`,
            clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
            boxShadow: `0 2px 8px ${color}`,
          }} />
        );
      case 'diamond':
        return (
          <div style={{
            ...shapeStyles.base,
            width: size * 0.8,
            height: size,
            background: `linear-gradient(135deg, ${lightColor} 0%, ${color} 50%, ${darkColor} 100%)`,
            transform: 'rotate(45deg)',
            borderRadius: 4,
            boxShadow: `inset 2px 2px 4px rgba(255,255,255,0.4), inset -2px -2px 4px rgba(0,0,0,0.2), 0 2px 8px ${color}`,
          }} />
        );
      case 'clover':
        return (
          <div style={shapeStyles.base}>
            <div style={{ position: 'relative', width: size, height: size }}>
              {[0, 90, 180, 270].map((angle, i) => (
                <div key={i} style={{
                  position: 'absolute',
                  width: size * 0.45,
                  height: size * 0.45,
                  background: `radial-gradient(ellipse at 30% 30%, ${lightColor}, ${color}, ${darkColor})`,
                  borderRadius: '50%',
                  top: angle === 0 ? 0 : angle === 180 ? size * 0.55 : size * 0.27,
                  left: angle === 270 ? 0 : angle === 90 ? size * 0.55 : size * 0.27,
                }} />
              ))}
              <div style={{
                position: 'absolute',
                bottom: -2,
                left: '45%',
                width: 3,
                height: size * 0.3,
                background: darkColor,
                borderRadius: 2,
              }} />
            </div>
          </div>
        );
      case 'moon':
        return (
          <div style={shapeStyles.base}>
            <div style={{
              width: size,
              height: size,
              background: `radial-gradient(circle at 70% 30%, ${lightColor}, ${color}, ${darkColor})`,
              borderRadius: '50%',
              position: 'relative',
              boxShadow: `0 0 10px ${color}`,
            }}>
              <div style={{
                position: 'absolute',
                top: '10%',
                right: '5%',
                width: '60%',
                height: '60%',
                background: '#312e81',
                borderRadius: '50%',
              }} />
            </div>
          </div>
        );
      case 'sun':
        return (
          <div style={shapeStyles.base}>
            <div style={{
              width: size * 0.6,
              height: size * 0.6,
              background: `radial-gradient(circle at 30% 30%, ${lightColor}, ${color}, ${darkColor})`,
              borderRadius: '50%',
              boxShadow: `0 0 ${size * 0.4}px ${color}`,
            }} />
          </div>
        );
      case 'drop':
        return (
          <div style={shapeStyles.base}>
            <div style={{
              width: size * 0.6,
              height: size,
              background: `radial-gradient(ellipse at 40% 30%, ${lightColor}, ${color}, ${darkColor})`,
              borderRadius: '50% 50% 50% 50% / 30% 30% 70% 70%',
              boxShadow: `inset 3px 3px 6px rgba(255,255,255,0.4), 0 2px 8px ${color}`,
            }} />
          </div>
        );
      case 'flower':
        return (
          <div style={shapeStyles.base}>
            <div style={{ position: 'relative', width: size, height: size }}>
              {[0, 72, 144, 216, 288].map((angle, i) => (
                <div key={i} style={{
                  position: 'absolute',
                  width: size * 0.4,
                  height: size * 0.4,
                  background: `radial-gradient(ellipse at 30% 30%, ${lightColor}, ${color}, ${darkColor})`,
                  borderRadius: '50%',
                  top: size * 0.5 + Math.sin(angle * Math.PI / 180) * size * 0.35 - size * 0.2,
                  left: size * 0.5 + Math.cos(angle * Math.PI / 180) * size * 0.35 - size * 0.2,
                }} />
              ))}
              <div style={{
                position: 'absolute',
                top: '35%',
                left: '35%',
                width: '30%',
                height: '30%',
                background: '#facc15',
                borderRadius: '50%',
              }} />
            </div>
          </div>
        );
      default:
        return <div style={{ ...shapeStyles.base, background: color, borderRadius: '50%' }} />;
    }
  };

  const allMatched = cards.every(c => c.matched);

  return (
    <div className="game-container" style={{
      background: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 50%, #3730a3 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      overflow: 'hidden',
    }}>
      {/* Decorative background elements */}
      {[...Array(20)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 37) % 100}%`,
          top: `${(i * 61) % 100}%`,
          width: 4,
          height: 4,
          background: 'white',
          borderRadius: '50%',
          opacity: 0.1,
        }} />
      ))}

      {/* HUD */}
      <div style={{
        background: 'rgba(0,0,0,0.4)',
        padding: '8px 20px',
        borderRadius: 20,
        marginBottom: 20,
        border: '1px solid rgba(168,85,247,0.5)',
      }}>
        <span style={{ color: '#d8b4fe', fontSize: 16, fontWeight: 'bold' }}>
          MOVES: {moves}
        </span>
      </div>

      {/* Card grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 10,
        background: 'rgba(0,0,0,0.3)',
        padding: 12,
        borderRadius: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
      }}>
        {cards.map(c => (
          <div
            key={c.id}
            onClick={() => flip(c.id)}
            style={{
              width: 60,
              height: 60,
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              perspective: '1000px',
            }}
          >
            <div style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              transformStyle: 'preserve-3d',
              transition: 'transform 0.4s ease-out',
              transform: c.flipped || c.matched ? 'rotateY(180deg)' : 'rotateY(0)',
            }}>
              {/* Card back */}
              <div style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 50%, #581c87 100%)',
                boxShadow: `
                  inset 0 2px 4px rgba(255,255,255,0.3),
                  inset 0 -2px 4px rgba(0,0,0,0.2),
                  0 4px 12px rgba(0,0,0,0.3)
                `,
                backfaceVisibility: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <div style={{
                  width: 30,
                  height: 30,
                  border: '3px solid rgba(255,255,255,0.3)',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 20 }}>?</span>
                </div>
              </div>

              {/* Card front */}
              <div style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 12,
                background: c.matched
                  ? 'linear-gradient(135deg, #166534 0%, #15803d 50%, #22c55e 100%)'
                  : 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
                boxShadow: c.matched
                  ? '0 0 20px rgba(34,197,94,0.5), inset 0 2px 4px rgba(255,255,255,0.2)'
                  : 'inset 0 2px 4px rgba(255,255,255,0.1), 0 4px 12px rgba(0,0,0,0.3)',
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {renderShape(c.shape, c.color, c.lightColor, c.darkColor, 32)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 24,
              color: '#a855f7',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(168,85,247,0.5)',
            }}>
              MEMORY MATCH
            </div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
              {symbols.slice(0, 4).map((s, i) => (
                <div key={i} style={{
                  width: 40,
                  height: 40,
                  background: 'rgba(0,0,0,0.3)',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {renderShape(s.shape, s.color, s.lightColor, s.darkColor, 24)}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              FIND ALL MATCHING PAIRS!
            </div>
            <div style={{
              fontSize: 14,
              color: '#a855f7',
              padding: '12px 24px',
              border: '2px solid #a855f7',
              borderRadius: 8,
            }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {allMatched && started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#22c55e',
              marginBottom: 16,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
            }}>
              YOU WIN!
            </div>
            <div style={{ fontSize: 18, color: '#d8b4fe', marginBottom: 8 }}>
              {moves} MOVES
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              {moves <= 12 ? 'PERFECT!' : moves <= 16 ? 'GREAT!' : 'GOOD JOB!'}
            </div>
            <div
              onClick={resetGame}
              style={{
                fontSize: 14,
                color: '#a855f7',
                padding: '12px 24px',
                border: '2px solid #a855f7',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemoryMatch;
