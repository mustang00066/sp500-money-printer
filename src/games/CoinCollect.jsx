import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sounds } from '../audio';

const CoinCollect = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 175, y: 240 });
  const [coins, setCoins] = useState([]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const containerRef = useRef(null);

  const generateCoins = useCallback(() => {
    const c = [];
    for (let i = 0; i < 10; i++) {
      c.push({
        id: i,
        x: Math.random() * 280 + 35,
        y: Math.random() * 380 + 50
      });
    }
    return c;
  }, []);

  const resetGame = useCallback(() => {
    setPlayer({ x: 175, y: 240 });
    setCoins(generateCoins());
    setScore(0);
    setTime(30);
    setStarted(true);
    sounds.start();
  }, [generateCoins]);

  useEffect(() => {
    if (!isActive || !started || time <= 0) return;

    const timer = setInterval(() => {
      setTime(t => {
        if (t <= 1) {
          setBest(b => Math.max(b, score));
          sounds.gameOver();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, started, time, score]);

  useEffect(() => {
    if (!isActive || !started || time <= 0) return;

    const handleMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = e.touches?.[0]?.clientX || e.clientX;
      const clientY = e.touches?.[0]?.clientY || e.clientY;
      setPlayer({
        x: Math.max(20, Math.min(330, clientX - rect.left)),
        y: Math.max(20, Math.min(460, clientY - rect.top))
      });
    };

    const container = containerRef.current;
    container?.addEventListener('touchmove', handleMove, { passive: true });
    container?.addEventListener('mousemove', handleMove);

    const loop = setInterval(() => {
      setCoins(c => {
        const remaining = c.filter(coin => {
          const dist = Math.sqrt((coin.x - player.x) ** 2 + (coin.y - player.y) ** 2);
          if (dist < 30) {
            setScore(s => s + 10);
            sounds.collect();
            return false;
          }
          return true;
        });

        // Spawn new coins
        if (Math.random() < 0.03) {
          remaining.push({
            id: Date.now(),
            x: Math.random() * 280 + 35,
            y: Math.random() * 380 + 50
          });
        }

        return remaining;
      });
    }, 30);

    return () => {
      clearInterval(loop);
      container?.removeEventListener('touchmove', handleMove);
      container?.removeEventListener('mousemove', handleMove);
    };
  }, [isActive, started, time, player.x, player.y]);

  const handleClick = () => {
    if (!started || time <= 0) {
      resetGame();
    }
  };

  // 3D coin render function
  const renderCoin = (c) => (
    <div
      key={c.id}
      style={{
        position: 'absolute',
        left: c.x - 16,
        top: c.y - 16,
        width: 32,
        height: 32,
        background: 'radial-gradient(circle at 35% 35%, #fef9c3 0%, #facc15 40%, #ca8a04 100%)',
        borderRadius: '50%',
        boxShadow: '0 0 15px rgba(250,204,21,0.6), inset -3px -3px 6px rgba(0,0,0,0.2), inset 3px 3px 6px rgba(255,255,255,0.4)',
      }}
    >
      {/* Dollar sign */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        color: '#a16207',
        fontWeight: 'bold',
        fontSize: 16,
        textShadow: '0 1px 0 rgba(255,255,255,0.5)',
      }}>
        $
      </div>
    </div>
  );

  // 3D player render function
  const renderPlayer = () => (
    <div style={{
      position: 'absolute',
      left: player.x - 18,
      top: player.y - 18,
      width: 36,
      height: 36,
    }}>
      {/* Body */}
      <div style={{
        width: 36,
        height: 36,
        background: 'radial-gradient(circle at 40% 40%, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)',
        borderRadius: '50%',
        boxShadow: '0 4px 12px rgba(59,130,246,0.5), inset -3px -3px 6px rgba(0,0,0,0.2), inset 3px 3px 6px rgba(255,255,255,0.3)',
      }}>
        {/* Eyes */}
        <div style={{
          position: 'absolute',
          top: 10,
          left: 8,
          width: 8,
          height: 8,
          background: 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)',
          borderRadius: '50%',
        }}>
          <div style={{
            position: 'absolute',
            right: 1,
            top: 2,
            width: 4,
            height: 4,
            background: '#1e3a8a',
            borderRadius: '50%',
          }} />
        </div>
        <div style={{
          position: 'absolute',
          top: 10,
          right: 8,
          width: 8,
          height: 8,
          background: 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)',
          borderRadius: '50%',
        }}>
          <div style={{
            position: 'absolute',
            right: 1,
            top: 2,
            width: 4,
            height: 4,
            background: '#1e3a8a',
            borderRadius: '50%',
          }} />
        </div>
        {/* Smile */}
        <div style={{
          position: 'absolute',
          bottom: 10,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 12,
          height: 6,
          borderBottom: '3px solid #1e3a8a',
          borderRadius: '0 0 10px 10px',
        }} />
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="game-container"
      style={{ background: 'linear-gradient(180deg, #ea580c 0%, #f59e0b 50%, #fbbf24 100%)' }}
    >
      {/* Background decoration */}
      {[...Array(8)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 40) % 100}%`,
          top: `${(i * 35) % 100}%`,
          width: 60,
          height: 60,
          background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      ))}

      {/* Stats */}
      <div style={{
        position: 'absolute',
        top: 12,
        left: 12,
        color: 'white',
        fontWeight: 'bold',
        background: 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
        padding: '8px 16px',
        borderRadius: 10,
        boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1)',
      }}>
        COINS: {score / 10}
      </div>
      <div style={{
        position: 'absolute',
        top: 12,
        right: 12,
        color: time <= 10 ? '#fef08a' : 'white',
        fontWeight: 'bold',
        background: time <= 10
          ? 'linear-gradient(180deg, rgba(185,28,28,0.5), rgba(127,29,29,0.7))'
          : 'linear-gradient(180deg, rgba(0,0,0,0.4), rgba(0,0,0,0.6))',
        padding: '8px 16px',
        borderRadius: 10,
        boxShadow: time <= 10 ? '0 0 15px rgba(239,68,68,0.4)' : 'none',
      }}>
        {time}s
      </div>

      {/* Score */}
      <div style={{
        position: 'absolute',
        top: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 28,
        textShadow: '0 0 15px rgba(250,204,21,0.8), 2px 2px 4px rgba(0,0,0,0.4)',
      }}>
        {score}
      </div>

      {/* Coins */}
      {coins.map(renderCoin)}

      {/* Player */}
      {renderPlayer()}

      {/* Start overlay */}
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
              COIN COLLECT
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              marginBottom: 24
            }}>
              <div style={{
                width: 40,
                height: 40,
                background: 'radial-gradient(circle at 35% 35%, #fef9c3, #facc15, #ca8a04)',
                borderRadius: '50%',
                boxShadow: '0 0 20px rgba(250,204,21,0.6), inset -3px -3px 6px rgba(0,0,0,0.2)',
              }} />
              <div style={{
                width: 36,
                height: 36,
                background: 'radial-gradient(circle at 40% 40%, #93c5fd, #3b82f6, #1d4ed8)',
                borderRadius: '50%',
                boxShadow: '0 0 15px rgba(59,130,246,0.5)',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              COLLECT ALL THE COINS!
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

      {/* Time up overlay */}
      {time <= 0 && started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
              fontWeight: 'bold',
            }}>
              TIME'S UP!
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8, color: '#fff' }}>
              {score}
            </div>
            <div style={{ fontSize: 16, color: '#94a3b8', marginBottom: 16 }}>
              {score / 10} coins collected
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

export default CoinCollect;
