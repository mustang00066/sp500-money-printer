import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const Dirtbike = ({ isActive }) => {
  const [bike, setBike] = useState({
    x: 100,
    y: 300,
    vx: 0,
    vy: 0,
    angle: 0,
    angularVel: 0,
    wheelAngle: 0,
    grounded: true
  });
  const [terrain, setTerrain] = useState([]);
  const [camera, setCamera] = useState(0);
  const [distance, setDistance] = useState(0);
  const [crashed, setCrashed] = useState(false);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [leaning, setLeaning] = useState(0); // -1 back, 0 neutral, 1 forward
  const [accelerating, setAccelerating] = useState(false);
  const frameRef = useRef();
  const containerRef = useRef();

  const generateTerrain = useCallback(() => {
    const t = [];
    let x = 0;
    let y = 350;

    // Starting flat section
    t.push({ x: 0, y: 350, type: 'flat', w: 200 });
    x = 200;

    while (x < 8000) {
      const type = Math.random();

      if (type < 0.25) {
        // Flat section
        const w = 100 + Math.random() * 150;
        t.push({ x, y, type: 'flat', w });
        x += w;
      } else if (type < 0.5) {
        // Hill up
        const h = 40 + Math.random() * 80;
        const w = 120 + Math.random() * 80;
        t.push({ x, y, type: 'hillUp', w, h });
        x += w;
        y = Math.max(150, y - h);
      } else if (type < 0.7) {
        // Hill down
        const h = 40 + Math.random() * 80;
        const w = 120 + Math.random() * 80;
        t.push({ x, y, type: 'hillDown', w, h });
        x += w;
        y = Math.min(380, y + h);
      } else if (type < 0.85) {
        // Jump ramp
        const h = 60 + Math.random() * 40;
        t.push({ x, y, type: 'ramp', w: 80, h });
        x += 80;
        // Gap
        const gapW = 100 + Math.random() * 80;
        t.push({ x, y: 500, type: 'gap', w: gapW });
        x += gapW;
        // Landing slope
        t.push({ x, y: y - h * 0.3, type: 'landing', w: 100, h: h * 0.5 });
        x += 100;
      } else {
        // Loop-de-loop bump
        const w = 150;
        t.push({ x, y, type: 'bump', w, h: 50 + Math.random() * 30 });
        x += w;
      }
    }
    return t;
  }, []);

  const resetGame = useCallback(() => {
    setBike({
      x: 100,
      y: 300,
      vx: 0,
      vy: 0,
      angle: 0,
      angularVel: 0,
      wheelAngle: 0,
      grounded: true
    });
    setTerrain(generateTerrain());
    setCamera(0);
    setDistance(0);
    setCrashed(false);
    setLeaning(0);
    setAccelerating(false);
    setStarted(true);
    sounds.start();
  }, [generateTerrain]);

  // Touch/mouse controls
  const handleTouchStart = (e, side) => {
    e.stopPropagation();
    if (!started || crashed) {
      resetGame();
      return;
    }
    if (side === 'left') {
      setLeaning(-1);
      setAccelerating(true);
    } else {
      setLeaning(1);
      setAccelerating(true);
    }
  };

  const handleTouchEnd = (side) => {
    if (side === 'left' && leaning === -1) setLeaning(0);
    if (side === 'right' && leaning === 1) setLeaning(0);
    setAccelerating(false);
  };

  useEffect(() => {
    if (!isActive || crashed || !started) return;

    const loop = () => {
      setBike(b => {
        let { x, y, vx, vy, angle, angularVel, wheelAngle, grounded } = b;

        // Acceleration
        if (accelerating) {
          vx = Math.min(vx + 0.3, 8);
        } else {
          vx = Math.max(vx - 0.05, 2); // Natural deceleration but always moving
        }

        // Apply velocity
        x += vx;
        vy += 0.5; // Gravity
        y += vy;

        // Update wheel rotation based on speed
        wheelAngle += vx * 8;

        // Find ground height at bike position
        let groundY = 500;
        let groundAngle = 0;

        for (const seg of terrain) {
          if (x >= seg.x && x < seg.x + seg.w) {
            const progress = (x - seg.x) / seg.w;

            if (seg.type === 'flat') {
              groundY = seg.y;
              groundAngle = 0;
            } else if (seg.type === 'hillUp') {
              groundY = seg.y - progress * seg.h;
              groundAngle = -Math.atan2(seg.h, seg.w) * (180 / Math.PI);
            } else if (seg.type === 'hillDown') {
              groundY = seg.y + progress * seg.h;
              groundAngle = Math.atan2(seg.h, seg.w) * (180 / Math.PI);
            } else if (seg.type === 'ramp') {
              groundY = seg.y - progress * seg.h;
              groundAngle = -Math.atan2(seg.h, seg.w) * (180 / Math.PI);
              if (progress > 0.9 && grounded) {
                vy = -10 - vx * 0.5; // Launch!
                sounds.jump();
              }
            } else if (seg.type === 'landing') {
              groundY = seg.y + progress * seg.h;
              groundAngle = Math.atan2(seg.h, seg.w) * (180 / Math.PI);
            } else if (seg.type === 'gap') {
              groundY = 550;
            } else if (seg.type === 'bump') {
              const bumpProgress = progress * Math.PI;
              groundY = seg.y - Math.sin(bumpProgress) * seg.h;
              groundAngle = -Math.cos(bumpProgress) * 25;
            }
            break;
          }
        }

        // Air control (leaning)
        if (!grounded) {
          angularVel += leaning * 3;
          angularVel *= 0.95;
          angle += angularVel;
        }

        // Ground collision
        const bikeBottom = y + 25;
        if (bikeBottom >= groundY) {
          if (groundY >= 500) {
            // Fell in gap
            setCrashed(true);
            setBest(best => Math.max(best, Math.floor(distance)));
            sounds.gameOver();
            return b;
          }

          // Check landing angle
          const normalizedAngle = ((angle % 360) + 360) % 360;
          const angleDiff = Math.abs(normalizedAngle - groundAngle);
          const adjustedDiff = Math.min(angleDiff, 360 - angleDiff);

          if (adjustedDiff > 70) {
            // Bad landing - crashed!
            setCrashed(true);
            setBest(best => Math.max(best, Math.floor(distance)));
            sounds.gameOver();
            return b;
          }

          // Good landing
          y = groundY - 25;
          vy = 0;
          angularVel = 0;
          angle = groundAngle * 0.8; // Smooth angle to terrain
          grounded = true;

          if (!b.grounded) {
            sounds.tap();
          }
        } else {
          grounded = false;
        }

        // Update camera and distance
        setCamera(x - 100);
        setDistance(d => d + vx * 0.1);

        return { x, y, vx, vy, angle, angularVel, wheelAngle, grounded };
      });

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, crashed, started, terrain, leaning, accelerating, distance]);

  const handleContainerClick = () => {
    if (!started || crashed) {
      resetGame();
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #87CEEB 0%, #98D8EA 50%, #B0E0E6 100%)',
        cursor: 'pointer',
        touchAction: 'none'
      }}
    >
      {/* Sun */}
      <div style={{
        position: 'absolute',
        top: 30,
        right: 60,
        width: 50,
        height: 50,
        background: 'radial-gradient(circle, #FFE87C, #FFD700)',
        borderRadius: '50%',
        boxShadow: '0 0 40px #FFD700'
      }} />

      {/* Clouds */}
      {[0, 150, 300].map((offset, i) => (
        <div key={i} style={{
          position: 'absolute',
          top: 40 + i * 30,
          left: ((offset - camera * 0.1) % 400) + 50,
          width: 60 + i * 20,
          height: 25,
          background: 'white',
          borderRadius: 20,
          opacity: 0.8
        }} />
      ))}

      {/* Distance display */}
      <div style={{
        position: 'absolute',
        top: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.6)',
        padding: '8px 20px',
        borderRadius: 20,
        color: 'white',
        fontWeight: 'bold',
        fontSize: 20
      }}>
        {Math.floor(distance)}m
      </div>

      {/* Terrain */}
      <svg style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        overflow: 'visible'
      }}>
        <defs>
          <linearGradient id="grassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4CAF50" />
            <stop offset="100%" stopColor="#2E7D32" />
          </linearGradient>
          <linearGradient id="dirtGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8B4513" />
            <stop offset="100%" stopColor="#654321" />
          </linearGradient>
        </defs>

        {terrain.map((seg, i) => {
          const sx = seg.x - camera;
          if (sx < -300 || sx > 500) return null;

          if (seg.type === 'flat') {
            return (
              <g key={i}>
                <rect x={sx} y={seg.y} width={seg.w + 2} height={200} fill="url(#dirtGrad)" />
                <rect x={sx} y={seg.y} width={seg.w + 2} height={12} fill="url(#grassGrad)" />
              </g>
            );
          }

          if (seg.type === 'hillUp') {
            return (
              <g key={i}>
                <polygon
                  points={`${sx},${seg.y + 200} ${sx},${seg.y} ${sx + seg.w},${seg.y - seg.h} ${sx + seg.w},${seg.y + 200}`}
                  fill="url(#dirtGrad)"
                />
                <line x1={sx} y1={seg.y} x2={sx + seg.w} y2={seg.y - seg.h} stroke="#4CAF50" strokeWidth="12" strokeLinecap="round" />
              </g>
            );
          }

          if (seg.type === 'hillDown' || seg.type === 'landing') {
            return (
              <g key={i}>
                <polygon
                  points={`${sx},${seg.y + 200} ${sx},${seg.y} ${sx + seg.w},${seg.y + seg.h} ${sx + seg.w},${seg.y + 200}`}
                  fill="url(#dirtGrad)"
                />
                <line x1={sx} y1={seg.y} x2={sx + seg.w} y2={seg.y + seg.h} stroke="#4CAF50" strokeWidth="12" strokeLinecap="round" />
              </g>
            );
          }

          if (seg.type === 'ramp') {
            return (
              <g key={i}>
                <polygon
                  points={`${sx},${seg.y + 200} ${sx},${seg.y} ${sx + seg.w},${seg.y - seg.h} ${sx + seg.w},${seg.y + 200}`}
                  fill="url(#dirtGrad)"
                />
                <line x1={sx} y1={seg.y} x2={sx + seg.w} y2={seg.y - seg.h} stroke="#FF9800" strokeWidth="12" strokeLinecap="round" />
              </g>
            );
          }

          if (seg.type === 'bump') {
            const path = `M ${sx} ${seg.y} Q ${sx + seg.w / 2} ${seg.y - seg.h} ${sx + seg.w} ${seg.y}`;
            return (
              <g key={i}>
                <path d={`${path} L ${sx + seg.w} ${seg.y + 200} L ${sx} ${seg.y + 200} Z`} fill="url(#dirtGrad)" />
                <path d={path} stroke="#4CAF50" strokeWidth="12" fill="none" strokeLinecap="round" />
              </g>
            );
          }

          return null;
        })}
      </svg>

      {/* Bike */}
      {started && (
        <div style={{
          position: 'absolute',
          left: 100 - 30,
          top: bike.y - 30,
          width: 60,
          height: 45,
          transform: `rotate(${bike.angle}deg)`,
          transformOrigin: 'center bottom'
        }}>
          {/* Bike body */}
          <div style={{
            position: 'absolute',
            top: 5,
            left: 12,
            width: 36,
            height: 18,
            background: 'linear-gradient(180deg, #E53935, #C62828)',
            borderRadius: '10px 15px 5px 5px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
          }} />

          {/* Rider */}
          <div style={{
            position: 'absolute',
            top: -8,
            left: 20,
            width: 14,
            height: 16,
            background: 'linear-gradient(180deg, #FFE0B2, #FFCC80)',
            borderRadius: '50%'
          }} />
          {/* Helmet */}
          <div style={{
            position: 'absolute',
            top: -12,
            left: 18,
            width: 18,
            height: 14,
            background: 'linear-gradient(180deg, #1565C0, #0D47A1)',
            borderRadius: '50% 50% 40% 40%'
          }} />

          {/* Front wheel */}
          <div style={{
            position: 'absolute',
            bottom: -5,
            right: 2,
            width: 22,
            height: 22,
            background: '#333',
            borderRadius: '50%',
            border: '3px solid #555',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              width: 8,
              height: 8,
              background: '#888',
              borderRadius: '50%',
              transform: `rotate(${bike.wheelAngle}deg)`
            }}>
              <div style={{
                width: 2,
                height: 8,
                background: '#666',
                margin: '0 auto'
              }} />
            </div>
          </div>

          {/* Back wheel */}
          <div style={{
            position: 'absolute',
            bottom: -5,
            left: 2,
            width: 22,
            height: 22,
            background: '#333',
            borderRadius: '50%',
            border: '3px solid #555',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              width: 8,
              height: 8,
              background: '#888',
              borderRadius: '50%',
              transform: `rotate(${bike.wheelAngle}deg)`
            }}>
              <div style={{
                width: 2,
                height: 8,
                background: '#666',
                margin: '0 auto'
              }} />
            </div>
          </div>
        </div>
      )}

      {/* Control buttons (Bike Race style) */}
      {started && !crashed && (
        <>
          {/* Left button - lean back */}
          <div
            onTouchStart={(e) => handleTouchStart(e, 'left')}
            onTouchEnd={() => handleTouchEnd('left')}
            onMouseDown={(e) => handleTouchStart(e, 'left')}
            onMouseUp={() => handleTouchEnd('left')}
            onMouseLeave={() => handleTouchEnd('left')}
            style={{
              position: 'absolute',
              bottom: 20,
              left: 20,
              width: 80,
              height: 80,
              background: leaning === -1
                ? 'linear-gradient(135deg, #FF9800, #F57C00)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7))',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              cursor: 'pointer',
              userSelect: 'none',
              fontSize: 28,
              fontWeight: 'bold',
              color: leaning === -1 ? 'white' : '#333'
            }}
          >
            {'<'}
          </div>

          {/* Right button - lean forward */}
          <div
            onTouchStart={(e) => handleTouchStart(e, 'right')}
            onTouchEnd={() => handleTouchEnd('right')}
            onMouseDown={(e) => handleTouchStart(e, 'right')}
            onMouseUp={() => handleTouchEnd('right')}
            onMouseLeave={() => handleTouchEnd('right')}
            style={{
              position: 'absolute',
              bottom: 20,
              right: 20,
              width: 80,
              height: 80,
              background: leaning === 1
                ? 'linear-gradient(135deg, #FF9800, #F57C00)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7))',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              cursor: 'pointer',
              userSelect: 'none',
              fontSize: 28,
              fontWeight: 'bold',
              color: leaning === 1 ? 'white' : '#333'
            }}
          >
            {'>'}
          </div>
        </>
      )}

      {/* Start overlay */}
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#E53935', marginBottom: 20 }}>BIKE RACE</div>
            <div style={{
              width: 80,
              height: 50,
              position: 'relative',
              marginBottom: 20
            }}>
              {/* Mini bike preview */}
              <div style={{
                position: 'absolute',
                top: 10,
                left: 20,
                width: 40,
                height: 20,
                background: 'linear-gradient(180deg, #E53935, #C62828)',
                borderRadius: '8px 12px 4px 4px'
              }} />
              <div style={{
                position: 'absolute',
                bottom: 5,
                left: 15,
                width: 18,
                height: 18,
                background: '#333',
                borderRadius: '50%',
                border: '2px solid #555'
              }} />
              <div style={{
                position: 'absolute',
                bottom: 5,
                right: 15,
                width: 18,
                height: 18,
                background: '#333',
                borderRadius: '50%',
                border: '2px solid #555'
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              LEAN LEFT/RIGHT TO BALANCE
            </div>
            <div style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4' }}>
              TAP TO START
            </div>
            {best > 0 && (
              <div style={{ fontSize: 12, color: '#facc15', marginTop: 12 }}>
                BEST: {best}m
              </div>
            )}
          </div>
        </div>
      )}

      {/* Crashed overlay */}
      {crashed && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#E53935', marginBottom: 8 }}>CRASHED!</div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 8 }}>
              {Math.floor(distance)}m
            </div>
            {Math.floor(distance) >= best && distance > 0 && (
              <div style={{ color: '#facc15', fontSize: 14, marginBottom: 8 }}>NEW RECORD!</div>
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

export default Dirtbike;
