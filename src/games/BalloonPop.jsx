import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const BalloonPop = ({ isActive }) => {
  const [balloons, setBalloons] = useState([]);
  const [pops, setPops] = useState([]);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState(0);
  const [started, setStarted] = useState(false);

  const balloonColors = [
    { main: '#ef4444', light: '#fca5a5', dark: '#b91c1c' }, // Red
    { main: '#22c55e', light: '#86efac', dark: '#15803d' }, // Green
    { main: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' }, // Blue
    { main: '#facc15', light: '#fef08a', dark: '#ca8a04' }, // Yellow
    { main: '#a855f7', light: '#d8b4fe', dark: '#7e22ce' }, // Purple
    { main: '#f97316', light: '#fdba74', dark: '#c2410c' }, // Orange
    { main: '#ec4899', light: '#f9a8d4', dark: '#be185d' }, // Pink
  ];

  const resetGame = useCallback(() => {
    setBalloons([]);
    setPops([]);
    setScore(0);
    setMissed(0);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || missed >= 10 || !started) return;

    const spawn = setInterval(() => {
      const color = balloonColors[Math.floor(Math.random() * balloonColors.length)];
      setBalloons(b => [...b, {
        id: Date.now(),
        x: Math.random() * 280 + 35,
        y: 580,
        color,
        size: 40 + Math.random() * 20,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.02 + Math.random() * 0.02,
        speed: 2 + Math.random() * 1.5,
      }]);
    }, 800);

    const move = setInterval(() => {
      setBalloons(b => {
        const next = b.map(x => ({
          ...x,
          y: x.y - x.speed,
          x: x.x + Math.sin(x.wobble) * 0.5,
          wobble: x.wobble + x.wobbleSpeed,
        }));
        const escaped = next.filter(x => x.y < -80);
        if (escaped.length > 0) {
          setMissed(m => {
            const newMissed = m + escaped.length;
            if (newMissed >= 10) sounds.gameOver();
            return newMissed;
          });
        }
        return next.filter(x => x.y >= -80);
      });

      // Clean up old pop effects
      setPops(p => p.filter(x => Date.now() - x.time < 400));
    }, 30);

    return () => {
      clearInterval(spawn);
      clearInterval(move);
    };
  }, [isActive, missed, started]);

  const pop = (e, balloon) => {
    e.stopPropagation();
    if (!started) return;

    // Add pop effect
    setPops(p => [...p, {
      id: balloon.id,
      x: balloon.x,
      y: balloon.y,
      color: balloon.color,
      size: balloon.size,
      time: Date.now(),
    }]);

    setBalloons(b => b.filter(x => x.id !== balloon.id));
    setScore(s => s + 10);
    sounds.pop();
  };

  const handleContainerClick = () => {
    if (!started || missed >= 10) {
      resetGame();
    }
  };

  // Render a realistic balloon
  const renderBalloon = (b) => (
    <div
      key={b.id}
      onClick={(e) => pop(e, b)}
      style={{
        position: 'absolute',
        left: b.x - b.size / 2,
        top: b.y - b.size * 0.6,
        cursor: 'pointer',
        transition: 'transform 0.1s',
      }}
    >
      {/* Balloon body */}
      <div style={{
        width: b.size,
        height: b.size * 1.2,
        background: `radial-gradient(ellipse at 30% 20%, ${b.color.light} 0%, ${b.color.main} 40%, ${b.color.dark} 100%)`,
        borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
        boxShadow: `
          inset -${b.size * 0.15}px ${b.size * 0.1}px ${b.size * 0.2}px rgba(255,255,255,0.4),
          inset ${b.size * 0.1}px -${b.size * 0.1}px ${b.size * 0.15}px rgba(0,0,0,0.2),
          0 ${b.size * 0.1}px ${b.size * 0.2}px rgba(0,0,0,0.15)
        `,
        position: 'relative',
      }}>
        {/* Shine highlight */}
        <div style={{
          position: 'absolute',
          top: '15%',
          left: '20%',
          width: '25%',
          height: '35%',
          background: 'radial-gradient(ellipse, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0) 100%)',
          borderRadius: '50%',
          transform: 'rotate(-30deg)',
        }} />
        {/* Secondary shine */}
        <div style={{
          position: 'absolute',
          top: '25%',
          left: '55%',
          width: '12%',
          height: '20%',
          background: 'rgba(255,255,255,0.4)',
          borderRadius: '50%',
        }} />
      </div>

      {/* Balloon knot */}
      <div style={{
        position: 'absolute',
        bottom: -4,
        left: '50%',
        transform: 'translateX(-50%)',
        width: b.size * 0.15,
        height: b.size * 0.1,
        background: b.color.dark,
        borderRadius: '50% 50% 50% 50%',
      }} />

      {/* String */}
      <svg
        style={{
          position: 'absolute',
          top: b.size * 1.2 - 2,
          left: '50%',
          transform: 'translateX(-50%)',
          overflow: 'visible',
        }}
        width="20"
        height="60"
      >
        <path
          d={`M 10 0 Q ${10 + Math.sin(b.wobble * 2) * 8} 30 10 60`}
          fill="none"
          stroke="#888"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );

  // Render pop effect
  const renderPop = (p) => {
    const age = (Date.now() - p.time) / 400;
    const scale = 1 + age * 2;
    const opacity = 1 - age;

    return (
      <div key={p.id} style={{
        position: 'absolute',
        left: p.x - p.size,
        top: p.y - p.size,
        width: p.size * 2,
        height: p.size * 2,
        pointerEvents: 'none',
      }}>
        {/* Burst particles */}
        {[...Array(8)].map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const distance = p.size * scale;
          return (
            <div key={i} style={{
              position: 'absolute',
              left: p.size + Math.cos(angle) * distance * 0.8,
              top: p.size + Math.sin(angle) * distance * 0.8,
              width: 8 + Math.random() * 6,
              height: 8 + Math.random() * 6,
              background: p.color.main,
              borderRadius: '50%',
              opacity: opacity,
              transform: `scale(${1 - age})`,
            }} />
          );
        })}
      </div>
    );
  };

  return (
    <div onClick={handleContainerClick} className="game-container" style={{
      background: 'linear-gradient(180deg, #60a5fa 0%, #93c5fd 50%, #bae6fd 100%)',
      overflow: 'hidden',
    }}>
      {/* Sun */}
      <div style={{
        position: 'absolute',
        top: 20,
        right: 30,
        width: 60,
        height: 60,
        background: 'radial-gradient(circle, #fef08a 0%, #facc15 50%, rgba(250,204,21,0) 70%)',
        borderRadius: '50%',
        boxShadow: '0 0 40px #facc15',
      }} />

      {/* Fluffy clouds */}
      {[
        { x: 10, y: 60, scale: 1 },
        { x: 200, y: 120, scale: 0.8 },
        { x: 80, y: 180, scale: 1.2 },
        { x: 250, y: 40, scale: 0.9 },
        { x: -20, y: 140, scale: 1.1 },
      ].map((cloud, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: cloud.x,
          top: cloud.y,
          transform: `scale(${cloud.scale})`,
        }}>
          <div style={{
            width: 80,
            height: 40,
            background: 'radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.95), rgba(255,255,255,0.8))',
            borderRadius: '50%',
            boxShadow: '0 5px 15px rgba(0,0,0,0.05)',
          }} />
          <div style={{
            position: 'absolute',
            top: -15,
            left: 15,
            width: 50,
            height: 35,
            background: 'rgba(255,255,255,0.9)',
            borderRadius: '50%',
          }} />
          <div style={{
            position: 'absolute',
            top: -8,
            left: 40,
            width: 35,
            height: 30,
            background: 'rgba(255,255,255,0.85)',
            borderRadius: '50%',
          }} />
        </div>
      ))}

      {/* HUD */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: 16,
        background: 'rgba(255,255,255,0.9)',
        padding: '8px 16px',
        borderRadius: 20,
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      }}>
        <span style={{ color: '#1e40af', fontSize: 14, fontWeight: 'bold' }}>
          SCORE: {score}
        </span>
      </div>

      <div style={{
        position: 'absolute',
        top: 16,
        right: 16,
        background: missed >= 8 ? 'rgba(254,202,202,0.95)' : 'rgba(255,255,255,0.9)',
        padding: '8px 16px',
        borderRadius: 20,
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      }}>
        <span style={{ color: missed >= 8 ? '#dc2626' : '#1e40af', fontSize: 14, fontWeight: 'bold' }}>
          MISSED: {missed}/10
        </span>
      </div>

      {/* Pop effects */}
      {pops.map(renderPop)}

      {/* Balloons */}
      {balloons.map(renderBalloon)}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.8)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 24,
              color: '#60a5fa',
              marginBottom: 24,
              textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
            }}>
              BALLOON POP
            </div>

            {/* Preview balloons */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, justifyContent: 'center' }}>
              {balloonColors.slice(0, 5).map((color, i) => (
                <div key={i} style={{
                  width: 30,
                  height: 36,
                  background: `radial-gradient(ellipse at 30% 20%, ${color.light}, ${color.main}, ${color.dark})`,
                  borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                  boxShadow: 'inset -4px 3px 8px rgba(255,255,255,0.4)',
                  transform: `rotate(${(i - 2) * 10}deg)`,
                }} />
              ))}
            </div>

            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              POP ALL THE BALLOONS!
            </div>

            <div style={{
              fontSize: 14,
              color: '#4F4',
              padding: '12px 24px',
              border: '2px solid #4F4',
              borderRadius: 8,
              cursor: 'pointer',
            }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {missed >= 10 && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 16 }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            <div style={{
              fontSize: 12,
              marginTop: 20,
              color: '#4F4',
              padding: '10px 20px',
              border: '2px solid #4F4',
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

export default BalloonPop;
