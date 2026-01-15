import React, { useState, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const Game2048 = ({ isActive }) => {
  const initGrid = useCallback(() => {
    const g = Array(4).fill(null).map(() => Array(4).fill(0));
    const r1 = Math.floor(Math.random() * 16);
    const r2 = (r1 + 1 + Math.floor(Math.random() * 15)) % 16;
    g[Math.floor(r1 / 4)][r1 % 4] = 2;
    g[Math.floor(r2 / 4)][r2 % 4] = 2;
    return g;
  }, []);

  const [grid, setGrid] = useState(() => initGrid());
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const touchRef = useRef({ x: 0, y: 0 });

  const resetGame = useCallback(() => {
    setGrid(initGrid());
    setScore(0);
    setGameOver(false);
    setStarted(true);
    sounds.start();
  }, [initGrid]);

  const addTile = useCallback((g) => {
    const empty = [];
    g.forEach((row, r) => row.forEach((cell, c) => {
      if (cell === 0) empty.push([r, c]);
    }));
    if (empty.length) {
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      g[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
  }, []);

  const checkGameOver = useCallback((g) => {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (g[r][c] === 0) return false;
        if (r < 3 && g[r][c] === g[r + 1][c]) return false;
        if (c < 3 && g[r][c] === g[r][c + 1]) return false;
      }
    }
    return true;
  }, []);

  const move = useCallback((dir) => {
    if (gameOver) return;
    if (!started) {
      resetGame();
      return;
    }

    const g = grid.map(row => [...row]);
    let moved = false;
    let addScore = 0;

    const slide = (arr) => {
      const filtered = arr.filter(x => x);
      const merged = [];
      for (let i = 0; i < filtered.length; i++) {
        if (filtered[i] === filtered[i + 1]) {
          merged.push(filtered[i] * 2);
          addScore += filtered[i] * 2;
          i++;
        } else {
          merged.push(filtered[i]);
        }
      }
      while (merged.length < 4) merged.push(0);
      return merged;
    };

    if (dir === 'left') {
      for (let r = 0; r < 4; r++) {
        const newRow = slide(g[r]);
        if (newRow.join() !== g[r].join()) moved = true;
        g[r] = newRow;
      }
    } else if (dir === 'right') {
      for (let r = 0; r < 4; r++) {
        const newRow = slide([...g[r]].reverse()).reverse();
        if (newRow.join() !== g[r].join()) moved = true;
        g[r] = newRow;
      }
    } else if (dir === 'up') {
      for (let c = 0; c < 4; c++) {
        const col = [g[0][c], g[1][c], g[2][c], g[3][c]];
        const newCol = slide(col);
        if (newCol.join() !== col.join()) moved = true;
        for (let r = 0; r < 4; r++) g[r][c] = newCol[r];
      }
    } else if (dir === 'down') {
      for (let c = 0; c < 4; c++) {
        const col = [g[3][c], g[2][c], g[1][c], g[0][c]];
        const newCol = slide(col);
        if (newCol.join() !== col.join()) moved = true;
        for (let r = 0; r < 4; r++) g[3 - r][c] = newCol[r];
      }
    }

    if (moved) {
      if (addScore > 0) sounds.collect();
      else sounds.move();

      addTile(g);
      setGrid(g);
      setScore(s => {
        const newScore = s + addScore;
        setBestScore(b => Math.max(b, newScore));
        return newScore;
      });

      if (checkGameOver(g)) {
        setGameOver(true);
        sounds.gameOver();
      }
    }
  }, [grid, gameOver, started, resetGame, addTile, checkGameOver]);

  const handleTouch = useCallback((e) => {
    if (e.type === 'touchstart' || e.type === 'mousedown') {
      touchRef.current = {
        x: e.touches?.[0]?.clientX || e.clientX,
        y: e.touches?.[0]?.clientY || e.clientY
      };
    } else {
      const dx = (e.changedTouches?.[0]?.clientX || e.clientX) - touchRef.current.x;
      const dy = (e.changedTouches?.[0]?.clientY || e.clientY) - touchRef.current.y;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
        move(dx > 0 ? 'right' : 'left');
      } else if (Math.abs(dy) > 30) {
        move(dy > 0 ? 'down' : 'up');
      }
    }
  }, [move]);

  // Enhanced tile colors with gradients
  const tileStyles = {
    0: { bg: 'linear-gradient(135deg, #cdc1b4, #b8afa3)', text: '#776e65' },
    2: { bg: 'linear-gradient(135deg, #eee4da, #e4d9cd)', text: '#776e65' },
    4: { bg: 'linear-gradient(135deg, #ede0c8, #e3d5bb)', text: '#776e65' },
    8: { bg: 'linear-gradient(135deg, #f9b581, #f2a05a)', text: '#ffffff' },
    16: { bg: 'linear-gradient(135deg, #f79d6f, #f58548)', text: '#ffffff' },
    32: { bg: 'linear-gradient(135deg, #f78268, #f66041)', text: '#ffffff' },
    64: { bg: 'linear-gradient(135deg, #f76545, #f44318)', text: '#ffffff' },
    128: { bg: 'linear-gradient(135deg, #eddb8b, #edcf61)', text: '#ffffff', glow: 'rgba(237,207,97,0.4)' },
    256: { bg: 'linear-gradient(135deg, #eedd7a, #edc850)', text: '#ffffff', glow: 'rgba(237,200,80,0.5)' },
    512: { bg: 'linear-gradient(135deg, #eede6c, #edc53f)', text: '#ffffff', glow: 'rgba(237,197,63,0.6)' },
    1024: { bg: 'linear-gradient(135deg, #eedf5e, #edc22e)', text: '#ffffff', glow: 'rgba(237,194,46,0.7)' },
    2048: { bg: 'linear-gradient(135deg, #eee04e, #edbf00)', text: '#ffffff', glow: 'rgba(237,191,0,0.8)' },
  };

  const getTileStyle = (val) => {
    const style = tileStyles[val] || { bg: 'linear-gradient(135deg, #3c3a32, #2a2820)', text: '#ffffff', glow: 'rgba(60,58,50,0.5)' };
    return style;
  };

  return (
    <div
      onTouchStart={handleTouch}
      onTouchEnd={handleTouch}
      onMouseDown={handleTouch}
      onMouseUp={handleTouch}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #faf8ef 0%, #f5f0e6 50%, #ebe6dc 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex',
        gap: 12,
        marginBottom: 16,
      }}>
        <div style={{
          background: 'linear-gradient(180deg, #bbada0, #a89b8e)',
          padding: '10px 20px',
          borderRadius: 8,
          boxShadow: '0 4px 8px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.2)',
        }}>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, textAlign: 'center' }}>SCORE</div>
          <div style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center' }}>{score}</div>
        </div>
        <div style={{
          background: 'linear-gradient(180deg, #bbada0, #a89b8e)',
          padding: '10px 20px',
          borderRadius: 8,
          boxShadow: '0 4px 8px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.2)',
        }}>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, textAlign: 'center' }}>BEST</div>
          <div style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center' }}>{bestScore}</div>
        </div>
      </div>

      {/* Game board */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 75px)',
        gap: 10,
        background: 'linear-gradient(180deg, #bbada0, #a89b8e)',
        padding: 12,
        borderRadius: 12,
        boxShadow: '0 8px 24px rgba(0,0,0,0.15), inset 0 2px 0 rgba(255,255,255,0.1)',
      }}>
        {grid.flat().map((val, i) => {
          const style = getTileStyle(val);
          return (
            <div key={i} style={{
              width: 75,
              height: 75,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: val > 512 ? 22 : val > 64 ? 28 : 32,
              background: style.bg,
              color: style.text,
              fontWeight: 'bold',
              boxShadow: val ? `
                inset 0 2px 4px rgba(255,255,255,0.3),
                inset 0 -2px 4px rgba(0,0,0,0.1),
                0 4px 8px rgba(0,0,0,0.15)
                ${style.glow ? `, 0 0 20px ${style.glow}` : ''}
              ` : 'inset 0 2px 4px rgba(0,0,0,0.1)',
              transition: 'transform 0.1s, background 0.2s',
              transform: val > 0 ? 'scale(1)' : 'scale(0.95)',
            }}>
              {val > 0 && (
                <span style={{
                  textShadow: val > 4 ? '0 2px 4px rgba(0,0,0,0.2)' : 'none',
                }}>
                  {val}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Instructions */}
      <div style={{
        color: '#776e65',
        fontSize: 12,
        marginTop: 16,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        <span style={{
          background: 'rgba(187,173,160,0.3)',
          padding: '6px 12px',
          borderRadius: 6,
        }}>
          SWIPE TO MOVE
        </span>
      </div>

      {!started && (
        <div className="overlay" style={{ background: 'rgba(250,248,239,0.95)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 56,
              color: '#776e65',
              marginBottom: 20,
              fontWeight: 'bold',
              textShadow: '2px 2px 4px rgba(0,0,0,0.1)',
            }}>
              2048
            </div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
              {[2, 4, 8, 16].map(n => {
                const style = getTileStyle(n);
                return (
                  <div key={n} style={{
                    width: 50,
                    height: 50,
                    background: style.bg,
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    color: style.text,
                    fontWeight: 'bold',
                    boxShadow: '0 3px 8px rgba(0,0,0,0.15)',
                  }}>
                    {n}
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              JOIN THE TILES TO GET 2048!
            </div>
            <div style={{
              fontSize: 14,
              color: '#8f7a66',
              padding: '14px 28px',
              background: 'linear-gradient(180deg, #bbada0, #a89b8e)',
              borderRadius: 8,
              cursor: 'pointer',
              boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
            }}>
              SWIPE TO START
            </div>
          </div>
        </div>
      )}

      {gameOver && (
        <div className="overlay" style={{ background: 'rgba(250,248,239,0.95)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#776e65',
              marginBottom: 16,
              fontWeight: 'bold',
            }}>
              GAME OVER
            </div>
            <div style={{
              fontSize: 24,
              color: '#f9b581',
              marginBottom: 8,
              fontWeight: 'bold',
            }}>
              {score}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              {score >= 2048 ? 'YOU WIN!' : score >= 1000 ? 'GREAT SCORE!' : 'TRY AGAIN!'}
            </div>
            <div
              onClick={resetGame}
              style={{
                fontSize: 14,
                color: '#fff',
                padding: '14px 28px',
                background: 'linear-gradient(180deg, #8f7a66, #7a6558)',
                borderRadius: 8,
                cursor: 'pointer',
                boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
              }}
            >
              TRY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Game2048;
