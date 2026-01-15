import React, { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const CrashIt = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 175, lane: 1 });
  const [obstacles, setObstacles] = useState([]);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [crashMode, setCrashMode] = useState(false);
  const [explosions, setExplosions] = useState([]);
  const frameRef = useRef();

  const LANES = [60, 175, 290];
  const CAR_WIDTH = 50;
  const CAR_HEIGHT = 80;

  const spawnObstacle = useCallback(() => {
    const lane = Math.floor(Math.random() * 3);
    const type = Math.random() > 0.7 ? 'bonus' : (Math.random() > 0.5 ? 'car' : 'truck');
    return {
      x: LANES[lane],
      y: -100,
      lane,
      type,
      id: Date.now() + Math.random()
    };
  }, []);

  const handleTap = (e) => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (gameOver) {
      setPlayer({ x: 175, lane: 1 });
      setObstacles([]);
      setScore(0);
      setSpeed(3);
      setGameOver(false);
      setCrashMode(false);
      setExplosions([]);
      sounds.start();
      return;
    }

    // Determine which side was tapped
    const rect = e.currentTarget.getBoundingClientRect();
    const tapX = (e.touches?.[0]?.clientX || e.clientX) - rect.left;
    const screenWidth = rect.width;

    if (tapX < screenWidth / 2) {
      // Move left
      setPlayer(p => {
        const newLane = Math.max(0, p.lane - 1);
        if (newLane !== p.lane) sounds.swipe();
        return { x: LANES[newLane], lane: newLane };
      });
    } else {
      // Move right
      setPlayer(p => {
        const newLane = Math.min(2, p.lane + 1);
        if (newLane !== p.lane) sounds.swipe();
        return { x: LANES[newLane], lane: newLane };
      });
    }
  };

  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    let lastSpawn = 0;
    const spawnInterval = 1500 - speed * 50;

    const loop = () => {
      const now = Date.now();

      // Spawn obstacles
      if (now - lastSpawn > spawnInterval) {
        setObstacles(obs => [...obs, spawnObstacle()]);
        lastSpawn = now;
      }

      // Move obstacles
      setObstacles(obs => {
        const newObs = obs.map(o => ({ ...o, y: o.y + speed })).filter(o => o.y < 600);

        // Check collisions
        newObs.forEach(o => {
          const playerLeft = player.x - CAR_WIDTH / 2;
          const playerRight = player.x + CAR_WIDTH / 2;
          const playerTop = 380;
          const playerBottom = 380 + CAR_HEIGHT;

          const obsLeft = o.x - CAR_WIDTH / 2;
          const obsRight = o.x + CAR_WIDTH / 2;
          const obsTop = o.y;
          const obsBottom = o.y + (o.type === 'truck' ? 100 : 80);

          if (playerRight > obsLeft && playerLeft < obsRight &&
              playerBottom > obsTop && playerTop < obsBottom) {

            if (o.type === 'bonus') {
              setScore(s => s + 50);
              sounds.collect();
              o.collected = true;
            } else if (crashMode) {
              // In crash mode, hitting obstacles gives points
              setScore(s => s + 100);
              setExplosions(exp => [...exp, { x: o.x, y: o.y, id: Date.now() }]);
              sounds.explosion();
              o.collected = true;
            } else {
              // Normal mode - hitting obstacle ends game
              setGameOver(true);
              sounds.gameOver();
            }
          }
        });

        return newObs.filter(o => !o.collected);
      });

      // Clean up explosions
      setExplosions(exp => exp.filter(e => Date.now() - e.id < 500));

      // Increase score and speed
      setScore(s => s + 1);
      if (score > 0 && score % 500 === 0) {
        setSpeed(s => Math.min(s + 0.5, 12));
      }

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, started, gameOver, player, speed, score, crashMode, spawnObstacle]);

  // Toggle crash mode every 10 seconds
  useEffect(() => {
    if (!started || gameOver) return;
    const interval = setInterval(() => {
      setCrashMode(m => {
        if (!m) sounds.powerUp();
        return !m;
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [started, gameOver]);

  const renderCar = (x, y, type, isPlayer = false) => {
    const color = isPlayer
      ? (crashMode ? '#ef4444' : '#3b82f6')
      : (type === 'bonus' ? '#fbbf24' : (type === 'truck' ? '#6b7280' : '#22c55e'));
    const height = type === 'truck' ? 100 : 80;

    return (
      <div style={{
        position: 'absolute',
        left: x - CAR_WIDTH / 2,
        top: y,
        width: CAR_WIDTH,
        height: height,
        background: `linear-gradient(180deg, ${color} 0%, ${color}cc 100%)`,
        borderRadius: '8px 8px 4px 4px',
        boxShadow: isPlayer
          ? `0 0 ${crashMode ? '20px' : '10px'} ${crashMode ? '#ef4444' : '#3b82f6'}`
          : '0 4px 8px rgba(0,0,0,0.3)',
        border: `2px solid ${isPlayer ? '#fff' : '#00000033'}`,
        transition: 'left 0.1s ease-out'
      }}>
        {/* Windows */}
        <div style={{
          position: 'absolute',
          top: 10,
          left: 8,
          right: 8,
          height: type === 'truck' ? 30 : 25,
          background: 'rgba(0,0,0,0.5)',
          borderRadius: 4
        }} />
        {/* Headlights for player */}
        {isPlayer && (
          <>
            <div style={{
              position: 'absolute',
              top: -5,
              left: 8,
              width: 10,
              height: 5,
              background: crashMode ? '#ff0' : '#fff',
              borderRadius: '4px 4px 0 0',
              boxShadow: `0 0 10px ${crashMode ? '#ff0' : '#fff'}`
            }} />
            <div style={{
              position: 'absolute',
              top: -5,
              right: 8,
              width: 10,
              height: 5,
              background: crashMode ? '#ff0' : '#fff',
              borderRadius: '4px 4px 0 0',
              boxShadow: `0 0 10px ${crashMode ? '#ff0' : '#fff'}`
            }} />
          </>
        )}
        {type === 'bonus' && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontSize: 24
          }}>⭐</div>
        )}
      </div>
    );
  };

  return (
    <div
      className="game-container"
      onClick={handleTap}
      onTouchStart={handleTap}
      style={{
        background: 'linear-gradient(180deg, #1f2937 0%, #111827 100%)',
        overflow: 'hidden',
        touchAction: 'manipulation'
      }}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#ef4444', marginBottom: 20 }}>CRASH IT!</div>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🚗💥</div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>
              TAP LEFT/RIGHT TO CHANGE LANES
            </div>
            <div style={{ fontSize: 10, color: '#ef4444', marginBottom: 16 }}>
              CRASH MODE ACTIVATES EVERY 10 SEC!
            </div>
            <div onClick={handleTap}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Road */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: '#374151'
          }}>
            {/* Lane lines */}
            {[1, 2].map(i => (
              <div key={i} style={{
                position: 'absolute',
                left: 50 + i * 115,
                top: 0,
                width: 4,
                height: '100%',
                background: 'repeating-linear-gradient(0deg, #fbbf24 0px, #fbbf24 30px, transparent 30px, transparent 60px)',
                animation: 'roadMove 0.3s linear infinite'
              }} />
            ))}
          </div>

          <style>{`
            @keyframes roadMove {
              0% { background-position: 0 0; }
              100% { background-position: 0 60px; }
            }
          `}</style>

          {/* Obstacles */}
          {obstacles.map(o => (
            <div key={o.id}>
              {renderCar(o.x, o.y, o.type)}
            </div>
          ))}

          {/* Explosions */}
          {explosions.map(e => (
            <div key={e.id} style={{
              position: 'absolute',
              left: e.x - 40,
              top: e.y - 40,
              width: 80,
              height: 80,
              background: 'radial-gradient(circle, #fbbf24, #ef4444, transparent)',
              borderRadius: '50%',
              animation: 'explode 0.5s ease-out forwards'
            }} />
          ))}

          <style>{`
            @keyframes explode {
              0% { transform: scale(0.5); opacity: 1; }
              100% { transform: scale(2); opacity: 0; }
            }
          `}</style>

          {/* Player car */}
          {renderCar(player.x, 380, 'player', true)}

          {/* HUD */}
          <div style={{
            position: 'absolute',
            top: 10,
            left: 10,
            right: 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div style={{
              background: 'rgba(0,0,0,0.7)',
              padding: '6px 12px',
              borderRadius: 8,
              color: 'white',
              fontSize: 14
            }}>
              {score}
            </div>
            {crashMode && (
              <div style={{
                background: 'rgba(239,68,68,0.8)',
                padding: '6px 12px',
                borderRadius: 8,
                color: 'white',
                fontSize: 12,
                animation: 'pulse 0.5s ease-in-out infinite'
              }}>
                CRASH MODE!
              </div>
            )}
          </div>

          <style>{`
            @keyframes pulse {
              0%, 100% { transform: scale(1); }
              50% { transform: scale(1.1); }
            }
          `}</style>

          {/* Controls hint */}
          <div style={{
            position: 'absolute',
            bottom: 20,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'space-between',
            padding: '0 40px',
            color: 'rgba(255,255,255,0.3)',
            fontSize: 10
          }}>
            <span>← TAP LEFT</span>
            <span>TAP RIGHT →</span>
          </div>
        </>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 12 }}>CRASHED!</div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 16 }}>Score: {score}</div>
            <div onClick={handleTap}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CrashIt;
