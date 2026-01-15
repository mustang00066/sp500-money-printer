import React, { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const TapTapDash = ({ isActive }) => {
  const [player, setPlayer] = useState({ x: 50, y: 240, direction: 1 });
  const [path, setPath] = useState([]);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(4);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [gems, setGems] = useState([]);
  const frameRef = useRef();
  const pathRef = useRef([]);

  const GRID_SIZE = 40;
  const PLAYER_SIZE = 24;

  // Generate initial path
  const generatePath = useCallback(() => {
    const newPath = [];
    let x = 2;
    let y = 6;
    let dir = 1; // 1 = right, 0 = down

    for (let i = 0; i < 100; i++) {
      newPath.push({ x: x * GRID_SIZE, y: y * GRID_SIZE, dir, hasGem: Math.random() > 0.7 });

      if (dir === 1) {
        x++;
        if (x > 7 || (Math.random() > 0.6 && x > 3)) {
          dir = 0;
        }
      } else {
        y++;
        if (y > 10 || (Math.random() > 0.6 && y > 2)) {
          dir = 1;
          y = Math.max(2, y - Math.floor(Math.random() * 4));
        }
      }
    }
    pathRef.current = newPath;
    return newPath;
  }, []);

  const resetGame = useCallback(() => {
    const newPath = generatePath();
    setPath(newPath);
    setPlayer({ x: newPath[0].x + GRID_SIZE / 2, y: newPath[0].y + GRID_SIZE / 2, direction: 1 });
    setScore(0);
    setSpeed(4);
    setGameOver(false);
    setGems(newPath.filter(p => p.hasGem).map((p, i) => ({
      x: p.x + GRID_SIZE / 2,
      y: p.y + GRID_SIZE / 2,
      id: i,
      collected: false
    })));
  }, [generatePath]);

  const handleTap = () => {
    if (!started) {
      setStarted(true);
      resetGame();
      sounds.start();
      return;
    }
    if (gameOver) {
      resetGame();
      sounds.start();
      return;
    }

    // Change direction
    setPlayer(p => {
      const newDir = p.direction === 1 ? 0 : 1;
      sounds.tap();
      return { ...p, direction: newDir };
    });
  };

  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    const loop = () => {
      setPlayer(p => {
        let { x, y, direction } = p;

        // Move player
        if (direction === 1) {
          x += speed;
        } else {
          y += speed;
        }

        // Check if on path
        const pathTile = pathRef.current.find(tile =>
          x > tile.x && x < tile.x + GRID_SIZE &&
          y > tile.y && y < tile.y + GRID_SIZE
        );

        if (!pathTile) {
          setGameOver(true);
          sounds.gameOver();
          return p;
        }

        // Collect gems
        setGems(gems => gems.map(g => {
          if (!g.collected && Math.abs(g.x - x) < 20 && Math.abs(g.y - y) < 20) {
            sounds.collect();
            setScore(s => s + 100);
            return { ...g, collected: true };
          }
          return g;
        }));

        // Increment score
        setScore(s => s + 1);

        // Increase speed over time
        if (score > 0 && score % 500 === 0) {
          setSpeed(s => Math.min(s + 0.5, 10));
        }

        return { x, y, direction };
      });

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [isActive, started, gameOver, speed, score]);

  // Camera offset to follow player
  const cameraX = Math.max(0, player.x - 150);
  const cameraY = Math.max(0, player.y - 250);

  return (
    <div
      className="game-container"
      onClick={handleTap}
      onTouchStart={handleTap}
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
        overflow: 'hidden',
        touchAction: 'manipulation'
      }}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#f59e0b', marginBottom: 20 }}>TAP TAP DASH</div>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🏃💨</div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>
              TAP TO CHANGE DIRECTION
            </div>
            <div style={{ fontSize: 10, color: '#22c55e', marginBottom: 16 }}>
              STAY ON THE PATH!
            </div>
            <div onClick={handleTap}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <div style={{
          position: 'absolute',
          transform: `translate(${-cameraX}px, ${-cameraY}px)`,
          transition: 'transform 0.1s linear'
        }}>
          {/* Path tiles */}
          {path.map((tile, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: tile.x,
              top: tile.y,
              width: GRID_SIZE,
              height: GRID_SIZE,
              background: 'linear-gradient(135deg, #475569, #334155)',
              border: '2px solid #64748b',
              borderRadius: 4,
              boxShadow: '0 4px 8px rgba(0,0,0,0.3)'
            }}>
              {/* Direction indicator */}
              {tile.dir === 1 && (
                <div style={{
                  position: 'absolute',
                  right: -8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  fontSize: 12
                }}>→</div>
              )}
              {tile.dir === 0 && (
                <div style={{
                  position: 'absolute',
                  bottom: -8,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  color: '#94a3b8',
                  fontSize: 12
                }}>↓</div>
              )}
            </div>
          ))}

          {/* Gems */}
          {gems.filter(g => !g.collected).map(g => (
            <div key={g.id} style={{
              position: 'absolute',
              left: g.x - 12,
              top: g.y - 12,
              width: 24,
              height: 24,
              background: 'radial-gradient(circle at 30% 30%, #fde047, #f59e0b)',
              borderRadius: '50%',
              boxShadow: '0 0 15px #fbbf24',
              animation: 'gemPulse 0.5s ease-in-out infinite'
            }} />
          ))}

          <style>{`
            @keyframes gemPulse {
              0%, 100% { transform: scale(1); }
              50% { transform: scale(1.2); }
            }
          `}</style>

          {/* Player */}
          <div style={{
            position: 'absolute',
            left: player.x - PLAYER_SIZE / 2,
            top: player.y - PLAYER_SIZE / 2,
            width: PLAYER_SIZE,
            height: PLAYER_SIZE,
            background: 'linear-gradient(135deg, #22c55e, #16a34a)',
            borderRadius: '50%',
            boxShadow: '0 0 20px #22c55e, 0 4px 8px rgba(0,0,0,0.3)',
            border: '2px solid #fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'left 0.05s, top 0.05s'
          }}>
            <div style={{
              width: 0,
              height: 0,
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderBottom: '10px solid white',
              transform: player.direction === 1 ? 'rotate(90deg)' : 'rotate(180deg)'
            }} />
          </div>
        </div>
      )}

      {/* HUD */}
      {started && !gameOver && (
        <div style={{
          position: 'absolute',
          top: 10,
          left: 10,
          right: 10,
          display: 'flex',
          justifyContent: 'space-between'
        }}>
          <div style={{
            background: 'rgba(0,0,0,0.7)',
            padding: '8px 16px',
            borderRadius: 8,
            color: '#22c55e',
            fontSize: 16,
            fontWeight: 'bold'
          }}>
            {score}
          </div>
          <div style={{
            background: 'rgba(0,0,0,0.7)',
            padding: '8px 16px',
            borderRadius: 8,
            color: '#fbbf24',
            fontSize: 12
          }}>
            Speed: {speed.toFixed(1)}x
          </div>
        </div>
      )}

      {/* Tap instruction */}
      {started && !gameOver && (
        <div style={{
          position: 'absolute',
          bottom: 30,
          left: '50%',
          transform: 'translateX(-50%)',
          color: 'rgba(255,255,255,0.4)',
          fontSize: 11,
          textAlign: 'center'
        }}>
          TAP TO TURN {player.direction === 1 ? 'DOWN ↓' : 'RIGHT →'}
        </div>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 12 }}>OFF THE PATH!</div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>Score: {score}</div>
            <div style={{ fontSize: 14, color: '#888', marginBottom: 16 }}>
              Gems: {gems.filter(g => g.collected).length}/{gems.length}
            </div>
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

export default TapTapDash;
