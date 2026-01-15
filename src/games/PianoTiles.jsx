import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const PianoTiles = ({ isActive }) => {
  const [tiles, setTiles] = useState([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  const resetGame = useCallback(() => {
    setTiles([]);
    setScore(0);
    setGameOver(false);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || !started || gameOver) return;

    const spawn = setInterval(() => {
      setTiles(t => [...t, { id: Date.now(), col: Math.floor(Math.random() * 4), y: -80 }]);
    }, 500 - Math.min(score * 2, 200));

    const move = setInterval(() => {
      setTiles(t => {
        const updated = t.map(tile => ({ ...tile, y: tile.y + 5 }));
        if (updated.some(tile => tile.y > 500)) {
          setGameOver(true);
          sounds.gameOver();
        }
        return updated.filter(tile => tile.y <= 520);
      });
    }, 20);

    return () => {
      clearInterval(spawn);
      clearInterval(move);
    };
  }, [isActive, started, gameOver, score]);

  const tap = (col) => {
    if (!started) {
      resetGame();
      return;
    }
    if (gameOver) {
      resetGame();
      return;
    }

    const tile = tiles.find(t => t.col === col && t.y > 280 && t.y < 520);
    if (tile) {
      setTiles(t => t.filter(x => x.id !== tile.id));
      setScore(s => s + 1);
      sounds.tap();
    } else {
      setGameOver(true);
      sounds.wrong();
    }
  };

  return (
    <div className="game-container" style={{ background: 'linear-gradient(180deg, #0c0c0c 0%, #1a1a1a 100%)', display: 'flex' }}>
      {[0, 1, 2, 3].map(col => (
        <div
          key={col}
          onClick={() => tap(col)}
          style={{
            flex: 1,
            borderRight: col < 3 ? '2px solid #333' : 'none',
            position: 'relative',
            cursor: 'pointer',
            background: col % 2 === 0
              ? 'linear-gradient(180deg, #f5f5f5 0%, #e0e0e0 50%, #d0d0d0 100%)'
              : 'linear-gradient(180deg, #ffffff 0%, #f5f5f5 50%, #e8e8e8 100%)'
          }}
        >
          {/* Hit zone indicator */}
          <div style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 280,
            height: 240,
            background: 'linear-gradient(180deg, rgba(34,197,94,0.15), rgba(34,197,94,0.25))',
            borderTop: '3px solid rgba(34, 197, 94, 0.5)',
            borderBottom: '3px solid rgba(34, 197, 94, 0.5)'
          }} />

          {tiles.filter(t => t.col === col).map(t => (
            <div key={t.id} style={{
              position: 'absolute',
              left: 4,
              right: 4,
              top: t.y,
              height: 80,
              background: 'linear-gradient(180deg, #374151 0%, #1f2937 50%, #111827 100%)',
              borderRadius: 6,
              boxShadow: '0 6px 0 #0f172a, 0 8px 12px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.1)'
            }} />
          ))}
        </div>
      ))}

      <div style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
        background: 'linear-gradient(180deg, rgba(0,0,0,0.6), rgba(0,0,0,0.8))',
        padding: '10px 24px',
        borderRadius: 12,
        boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
        textShadow: '0 2px 4px rgba(0,0,0,0.5)',
      }}>
        {score}
      </div>

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#fff',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(255,255,255,0.3)',
              fontWeight: 'bold',
            }}>
              PIANO TILES
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 24 }}>
              {[0, 1, 2, 3].map(i => (
                <div key={i} style={{
                  width: 36,
                  height: 60,
                  background: i === 1
                    ? 'linear-gradient(180deg, #374151, #1f2937, #111827)'
                    : 'linear-gradient(180deg, #ffffff, #f5f5f5, #e8e8e8)',
                  borderRadius: 6,
                  boxShadow: i === 1
                    ? '0 4px 0 #0f172a, inset 0 2px 4px rgba(255,255,255,0.1)'
                    : '0 4px 0 #9ca3af, inset 0 2px 4px rgba(255,255,255,0.5)'
                }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              TAP THE BLACK TILES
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

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
              fontWeight: 'bold',
            }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 12, color: '#fff' }}>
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
    </div>
  );
};

export default PianoTiles;
