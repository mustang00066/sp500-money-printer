import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const PacMan = ({ isActive }) => {
  const size = 15;
  const [pac, setPac] = useState({ x: 7, y: 7, dir: 'right' });
  const [ghosts, setGhosts] = useState([{ x: 2, y: 2, c: '#F00' }, { x: 12, y: 12, c: '#0FF' }]);
  const [dots, setDots] = useState([]);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);
  const dirRef = useRef('right');

  const initDots = useCallback(() => {
    const d = [];
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        if (Math.random() > 0.25) d.push(`${x},${y}`);
      }
    }
    return d;
  }, []);

  const resetGame = useCallback(() => {
    setPac({ x: 7, y: 7, dir: 'right' });
    setGhosts([{ x: 2, y: 2, c: '#F00' }, { x: 12, y: 12, c: '#0FF' }]);
    setDots(initDots());
    dirRef.current = 'right';
    setScore(0);
    setDead(false);
    setStarted(true);
    sounds.start();
  }, [initDots]);

  useEffect(() => {
    if (!isActive || dead || !started) return;

    const loop = setInterval(() => {
      setPac(p => {
        let x = p.x, y = p.y;
        if (dirRef.current === 'up') y = Math.max(0, y - 1);
        else if (dirRef.current === 'down') y = Math.min(size - 1, y + 1);
        else if (dirRef.current === 'left') x = Math.max(0, x - 1);
        else x = Math.min(size - 1, x + 1);
        return { x, y, dir: dirRef.current };
      });

      setDots(d => {
        const key = `${pac.x},${pac.y}`;
        if (d.includes(key)) {
          setScore(s => s + 10);
          sounds.collect();
          const remaining = d.filter(k => k !== key);
          if (remaining.length === 0) {
            sounds.victory();
          }
          return remaining;
        }
        return d;
      });

      setGhosts(g => g.map(gh => {
        const dirs = ['up', 'down', 'left', 'right'];
        const towardPac = [];
        if (pac.x > gh.x) towardPac.push('right');
        if (pac.x < gh.x) towardPac.push('left');
        if (pac.y > gh.y) towardPac.push('down');
        if (pac.y < gh.y) towardPac.push('up');

        const dir = Math.random() < 0.6 && towardPac.length > 0
          ? towardPac[Math.floor(Math.random() * towardPac.length)]
          : dirs[Math.floor(Math.random() * 4)];

        let x = gh.x, y = gh.y;
        if (dir === 'up') y = Math.max(0, y - 1);
        else if (dir === 'down') y = Math.min(size - 1, y + 1);
        else if (dir === 'left') x = Math.max(0, x - 1);
        else x = Math.min(size - 1, x + 1);

        if (x === pac.x && y === pac.y) {
          setDead(true);
          sounds.gameOver();
        }
        return { ...gh, x, y };
      }));
    }, 200);

    return () => clearInterval(loop);
  }, [isActive, dead, started, pac.x, pac.y]);

  const tap = (e) => {
    if (!started) {
      resetGame();
      return;
    }
    if (dead || dots.length === 0) {
      resetGame();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;

    if (Math.abs(dx) > Math.abs(dy)) {
      dirRef.current = dx > 0 ? 'right' : 'left';
    } else {
      dirRef.current = dy > 0 ? 'down' : 'up';
    }
    sounds.move();
  };

  const cell = 300 / size;

  return (
    <div onClick={tap} className="game-container" style={{
      background: 'linear-gradient(180deg, #000000 0%, #0a0a1a 50%, #0f0f2a 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <div style={{
        color: '#facc15',
        fontSize: 18,
        marginBottom: 12,
        fontWeight: 'bold',
        textShadow: '0 0 10px rgba(250,204,21,0.5)',
      }}>
        SCORE: {score}
      </div>

      <div style={{
        position: 'relative',
        width: 300,
        height: 300,
        borderRadius: 8,
        background: 'linear-gradient(180deg, #0f172a 0%, #1e1b4b 100%)',
        border: '4px solid #3b82f6',
        boxShadow: '0 0 30px rgba(59,130,246,0.5), inset 0 0 60px rgba(59,130,246,0.1)',
        overflow: 'hidden',
      }}>
        {/* Grid lines */}
        {[...Array(size)].map((_, i) => (
          <div key={`v${i}`} style={{
            position: 'absolute',
            left: i * cell,
            top: 0,
            width: 1,
            height: '100%',
            background: 'rgba(59,130,246,0.1)',
          }} />
        ))}
        {[...Array(size)].map((_, i) => (
          <div key={`h${i}`} style={{
            position: 'absolute',
            left: 0,
            top: i * cell,
            width: '100%',
            height: 1,
            background: 'rgba(59,130,246,0.1)',
          }} />
        ))}

        {/* Dots */}
        {dots.map(d => {
          const [x, y] = d.split(',').map(Number);
          return (
            <div key={d} style={{
              position: 'absolute',
              left: x * cell + cell / 2 - 4,
              top: y * cell + cell / 2 - 4,
              width: 8,
              height: 8,
              background: 'radial-gradient(circle at 35% 35%, #fef9c3, #fbbf24)',
              borderRadius: '50%',
              boxShadow: '0 0 6px rgba(251,191,36,0.6)',
            }} />
          );
        })}

        {/* PacMan */}
        {started && (
          <div style={{
            position: 'absolute',
            left: pac.x * cell + 1,
            top: pac.y * cell + 1,
            width: cell - 2,
            height: cell - 2,
            background: 'radial-gradient(circle at 40% 40%, #fef9c3 0%, #facc15 50%, #ca8a04 100%)',
            borderRadius: '50%',
            boxShadow: '0 0 15px rgba(250,204,21,0.8), inset -2px -2px 4px rgba(0,0,0,0.2)',
          }} />
        )}

        {/* Ghosts */}
        {started && ghosts.map((g, i) => {
          const isRed = g.c === '#F00';
          return (
            <div key={i} style={{
              position: 'absolute',
              left: g.x * cell + 1,
              top: g.y * cell + 1,
              width: cell - 2,
              height: cell - 2,
              background: isRed
                ? 'linear-gradient(180deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)'
                : 'linear-gradient(180deg, #67e8f9 0%, #06b6d4 50%, #0891b2 100%)',
              borderRadius: '50% 50% 20% 20%',
              boxShadow: `0 0 12px ${isRed ? 'rgba(239,68,68,0.7)' : 'rgba(6,182,212,0.7)'}`,
            }}>
              {/* Eyes */}
              <div style={{
                position: 'absolute',
                left: 2,
                top: 3,
                width: 6,
                height: 6,
                background: 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)',
                borderRadius: '50%',
              }}>
                <div style={{
                  position: 'absolute',
                  right: 0,
                  top: 1,
                  width: 3,
                  height: 3,
                  background: '#1e40af',
                  borderRadius: '50%',
                }} />
              </div>
              <div style={{
                position: 'absolute',
                right: 2,
                top: 3,
                width: 6,
                height: 6,
                background: 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)',
                borderRadius: '50%',
              }}>
                <div style={{
                  position: 'absolute',
                  right: 0,
                  top: 1,
                  width: 3,
                  height: 3,
                  background: '#1e40af',
                  borderRadius: '50%',
                }} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        color: '#64748b',
        marginTop: 12,
        fontSize: 11,
        background: 'rgba(0,0,0,0.3)',
        padding: '6px 16px',
        borderRadius: 8,
      }}>
        TAP TO CHANGE DIRECTION
      </div>

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#facc15',
              marginBottom: 24,
              textShadow: '0 0 30px rgba(250,204,21,0.6)',
              fontWeight: 'bold',
            }}>
              PAC-MAN
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
              <div style={{
                width: 36,
                height: 36,
                background: 'radial-gradient(circle at 35% 35%, #fef9c3, #facc15, #ca8a04)',
                borderRadius: '50%',
                boxShadow: '0 0 15px rgba(250,204,21,0.6)',
              }} />
              <div style={{
                width: 28,
                height: 28,
                background: 'linear-gradient(180deg, #fca5a5, #ef4444, #b91c1c)',
                borderRadius: '50% 50% 20% 20%',
                boxShadow: '0 0 10px rgba(239,68,68,0.5)',
              }} />
              <div style={{
                width: 28,
                height: 28,
                background: 'linear-gradient(180deg, #67e8f9, #06b6d4, #0891b2)',
                borderRadius: '50% 50% 20% 20%',
                boxShadow: '0 0 10px rgba(6,182,212,0.5)',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              EAT ALL THE DOTS!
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
          </div>
        </div>
      )}

      {dead && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              color: '#ef4444',
              fontSize: 32,
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
            }}>
              GAME OVER
            </div>
            <div style={{
              color: '#facc15',
              fontSize: 48,
              fontWeight: 'bold',
              marginBottom: 12,
            }}>
              {score}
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

      {dots.length === 0 && started && !dead && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              color: '#22c55e',
              fontSize: 32,
              marginBottom: 12,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
            }}>
              YOU WIN!
            </div>
            <div style={{
              color: '#facc15',
              fontSize: 48,
              fontWeight: 'bold',
              marginBottom: 12,
            }}>
              {score}
            </div>
            <div style={{
              fontSize: 14,
              marginTop: 16,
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
    </div>
  );
};

export default PacMan;
