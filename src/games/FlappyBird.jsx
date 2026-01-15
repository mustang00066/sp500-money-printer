import React, { useState, useRef, useEffect } from 'react';
import { sounds } from '../audio';

const FlappyBird = ({ isActive }) => {
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ w: 350, h: 480 });
  const [bird, setBird] = useState({ y: 0.45, vy: 0 });
  const [pipes, setPipes] = useState([]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [state, setState] = useState('idle');
  const [clouds] = useState(() =>
    [...Array(5)].map(() => ({
      x: Math.random() * 100,
      y: Math.random() * 30 + 5,
      size: Math.random() * 30 + 40
    }))
  );
  const frameRef = useRef();

  useEffect(() => {
    const updateDims = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDims({ w: rect.width || 350, h: rect.height || 480 });
      }
    };
    updateDims();
    window.addEventListener('resize', updateDims);
    return () => window.removeEventListener('resize', updateDims);
  }, []);

  const jump = (e) => {
    e?.stopPropagation?.();
    if (state === 'idle' || state === 'dead') {
      if (state === 'dead') {
        setBest(b => Math.max(b, score));
      }
      setBird({ y: 0.45, vy: 0 });
      setPipes([]);
      setScore(0);
      setState('playing');
      sounds.start();
    } else {
      // Gentler jump - key fix for difficulty
      setBird(b => ({ ...b, vy: -0.008 }));
      sounds.jump();
    }
  };

  useEffect(() => {
    if (!isActive || state !== 'playing') return;

    const loop = () => {
      setBird(b => {
        const ny = b.y + b.vy;
        // Adjusted bounds
        if (ny > 0.82 || ny < 0.03) {
          setState('dead');
          setBest(best => Math.max(best, score));
          sounds.gameOver();
          return b;
        }
        // Gentler gravity
        return { y: ny, vy: Math.min(b.vy + 0.0004, 0.012) };
      });

      setPipes(p => {
        // Slower pipe movement
        let np = p.map(x => ({ ...x, x: x.x - 1.8 })).filter(x => x.x > -70);

        // More spacing between pipes
        if (!np.length || np[np.length - 1].x < dims.w - 220) {
          np.push({
            x: dims.w + 30,
            gapY: Math.random() * 0.3 + 0.35, // Keep gaps more centered
            passed: false
          });
        }

        np.forEach(pipe => {
          const birdX = 70;
          const birdY = bird.y * dims.h;

          if (pipe.x < birdX + 18 && pipe.x > birdX - 55 && !pipe.passed) {
            pipe.passed = true;
            setScore(s => s + 1);
            sounds.collect();
          }

          const gapCenter = pipe.gapY * dims.h;
          // Larger gap for easier gameplay
          const gapSize = dims.h * 0.35;

          if (pipe.x < birdX + 12 && pipe.x > birdX - 50) {
            if (birdY < gapCenter - gapSize / 2 + 10 || birdY > gapCenter + gapSize / 2 - 10) {
              setState('dead');
              setBest(best => Math.max(best, score));
              sounds.gameOver();
            }
          }
        });
        return np;
      });

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, state, bird.y, dims, score]);

  const groundH = dims.h * 0.1;

  return (
    <div
      ref={containerRef}
      onClick={jump}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #87CEEB 0%, #B0E0E6 50%, #E0F7FA 100%)',
        overflow: 'hidden'
      }}
    >
      {/* Sun */}
      <div style={{
        position: 'absolute',
        top: 30,
        right: 40,
        width: 50,
        height: 50,
        background: 'radial-gradient(circle, #FFE082 30%, #FFD54F 70%)',
        borderRadius: '50%',
        boxShadow: '0 0 40px rgba(255, 235, 59, 0.6)'
      }} />

      {/* Clouds */}
      {clouds.map((cloud, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${cloud.x}%`,
          top: `${cloud.y}%`,
          width: cloud.size,
          height: cloud.size * 0.6,
          background: 'rgba(255, 255, 255, 0.9)',
          borderRadius: '50%',
          boxShadow: `
            ${cloud.size * 0.4}px ${cloud.size * 0.1}px 0 rgba(255,255,255,0.9),
            -${cloud.size * 0.3}px ${cloud.size * 0.05}px 0 rgba(255,255,255,0.8)
          `
        }} />
      ))}

      {/* Ground with grass */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: groundH,
        background: 'linear-gradient(#8B4513, #654321)',
        zIndex: 10
      }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: groundH * 0.35,
          background: 'linear-gradient(#4CAF50, #388E3C)',
          borderBottom: '3px solid #2E7D32'
        }} />
      </div>

      {state !== 'idle' && (
        <>
          {/* Pipes with 3D effect */}
          {pipes.map((p, i) => {
            const gapCenter = p.gapY * dims.h;
            const gapSize = dims.h * 0.35;
            const pipeWidth = 55;
            const capWidth = 65;
            const capHeight = 24;

            return (
              <React.Fragment key={i}>
                {/* Top pipe */}
                <div style={{
                  position: 'absolute',
                  left: p.x,
                  top: 0,
                  width: pipeWidth,
                  height: Math.max(0, gapCenter - gapSize / 2),
                  background: 'linear-gradient(90deg, #4CAF50, #66BB6A, #4CAF50)',
                  borderRadius: '0 0 4px 4px',
                  boxShadow: 'inset -5px 0 10px rgba(0,0,0,0.2), inset 5px 0 10px rgba(255,255,255,0.2)'
                }}>
                  {/* Pipe cap */}
                  <div style={{
                    position: 'absolute',
                    bottom: -2,
                    left: -(capWidth - pipeWidth) / 2,
                    width: capWidth,
                    height: capHeight,
                    background: 'linear-gradient(90deg, #388E3C, #4CAF50, #388E3C)',
                    borderRadius: 4,
                    boxShadow: '0 3px 6px rgba(0,0,0,0.3)'
                  }} />
                </div>

                {/* Bottom pipe */}
                <div style={{
                  position: 'absolute',
                  left: p.x,
                  top: gapCenter + gapSize / 2,
                  width: pipeWidth,
                  bottom: groundH,
                  background: 'linear-gradient(90deg, #4CAF50, #66BB6A, #4CAF50)',
                  borderRadius: '4px 4px 0 0',
                  boxShadow: 'inset -5px 0 10px rgba(0,0,0,0.2), inset 5px 0 10px rgba(255,255,255,0.2)'
                }}>
                  {/* Pipe cap */}
                  <div style={{
                    position: 'absolute',
                    top: -2,
                    left: -(capWidth - pipeWidth) / 2,
                    width: capWidth,
                    height: capHeight,
                    background: 'linear-gradient(90deg, #388E3C, #4CAF50, #388E3C)',
                    borderRadius: 4,
                    boxShadow: '0 -3px 6px rgba(0,0,0,0.2)'
                  }} />
                </div>
              </React.Fragment>
            );
          })}

          {/* Bird with better graphics */}
          <div style={{
            position: 'absolute',
            left: 55,
            top: bird.y * dims.h - 18,
            width: 40,
            height: 36,
            transform: `rotate(${Math.min(30, Math.max(-20, bird.vy * 800))}deg)`,
            zIndex: 5,
            transition: 'transform 0.05s'
          }}>
            {/* Body */}
            <div style={{
              position: 'absolute',
              width: 36,
              height: 30,
              background: 'linear-gradient(135deg, #FFD54F 0%, #FFC107 50%, #FF9800 100%)',
              borderRadius: '50%',
              border: '2px solid #E65100',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
            }}>
              {/* Wing */}
              <div style={{
                position: 'absolute',
                left: 6,
                top: 12,
                width: 14,
                height: 10,
                background: 'linear-gradient(#FFE082, #FFC107)',
                borderRadius: '50%',
                border: '1px solid #E65100'
              }} />
              {/* Eye */}
              <div style={{
                position: 'absolute',
                right: 6,
                top: 6,
                width: 12,
                height: 12,
                background: 'white',
                borderRadius: '50%',
                border: '1px solid #333'
              }}>
                <div style={{
                  position: 'absolute',
                  right: 2,
                  top: 3,
                  width: 6,
                  height: 6,
                  background: '#333',
                  borderRadius: '50%'
                }} />
              </div>
            </div>
            {/* Beak */}
            <div style={{
              position: 'absolute',
              right: -6,
              top: 12,
              width: 14,
              height: 10,
              background: 'linear-gradient(#FF5722, #E64A19)',
              borderRadius: '0 6px 6px 0',
              boxShadow: '1px 1px 3px rgba(0,0,0,0.3)'
            }} />
          </div>
        </>
      )}

      {/* Score display */}
      {state !== 'idle' && (
        <div style={{
          position: 'absolute',
          top: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 48,
          fontWeight: 'bold',
          color: 'white',
          textShadow: '2px 2px 4px rgba(0,0,0,0.5), -1px -1px 0 #333',
          zIndex: 20
        }}>
          {score}
        </div>
      )}

      {/* Start overlay */}
      {state === 'idle' && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, marginBottom: 16, color: '#FFD54F', textShadow: '2px 2px 4px rgba(0,0,0,0.5)' }}>
              FLAPPY BIRD
            </div>
            {/* Preview bird */}
            <div style={{
              width: 50,
              height: 40,
              background: 'linear-gradient(135deg, #FFD54F, #FFC107)',
              borderRadius: '50%',
              margin: '0 auto 16px',
              border: '3px solid #E65100',
              position: 'relative'
            }}>
              <div style={{
                position: 'absolute',
                right: -8,
                top: 14,
                width: 16,
                height: 12,
                background: '#FF5722',
                borderRadius: '0 6px 6px 0'
              }} />
              <div style={{
                position: 'absolute',
                right: 10,
                top: 8,
                width: 12,
                height: 12,
                background: 'white',
                borderRadius: '50%'
              }}>
                <div style={{
                  position: 'absolute',
                  right: 2,
                  top: 4,
                  width: 5,
                  height: 5,
                  background: '#333',
                  borderRadius: '50%'
                }} />
              </div>
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              TAP TO FLY THROUGH PIPES
            </div>
            <div style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4' }}>
              TAP TO START
            </div>
            {best > 0 && (
              <div style={{ fontSize: 12, color: '#facc15', marginTop: 12 }}>
                BEST: {best}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Game over overlay */}
      {state === 'dead' && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#ef4444', marginBottom: 8 }}>GAME OVER</div>
            <div style={{ fontSize: 40, fontWeight: 'bold', marginBottom: 8 }}>
              {score}
            </div>
            {score >= best && score > 0 && (
              <div style={{ color: '#facc15', fontSize: 14, marginBottom: 8 }}>NEW BEST!</div>
            )}
            <div style={{ fontSize: 10, marginTop: 12, color: '#888', padding: '8px 16px', border: '1px solid #888' }}>
              TAP TO RETRY
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FlappyBird;
