import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const Tetris = ({ isActive }) => {
  const shapes = [
    [[1,1,1,1]],
    [[1,1],[1,1]],
    [[0,1,0],[1,1,1]],
    [[1,0,0],[1,1,1]],
    [[0,0,1],[1,1,1]],
    [[0,1,1],[1,1,0]],
    [[1,1,0],[0,1,1]]
  ];

  const blockColors = [
    { main: '#06b6d4', light: '#67e8f9', dark: '#0891b2' }, // I - Cyan
    { main: '#facc15', light: '#fef08a', dark: '#ca8a04' }, // O - Yellow
    { main: '#a855f7', light: '#d8b4fe', dark: '#7e22ce' }, // T - Purple
    { main: '#f97316', light: '#fdba74', dark: '#c2410c' }, // L - Orange
    { main: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' }, // J - Blue
    { main: '#22c55e', light: '#86efac', dark: '#15803d' }, // S - Green
    { main: '#ef4444', light: '#fca5a5', dark: '#b91c1c' }, // Z - Red
  ];

  const [board, setBoard] = useState(() => Array(20).fill(null).map(() => Array(10).fill(0)));
  const [current, setCurrent] = useState({ shape: 0, rotation: 0, x: 4, y: 0 });
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  const getShape = useCallback((idx, rot) => {
    let s = shapes[idx];
    for (let r = 0; r < rot % 4; r++) {
      const newS = [];
      for (let c = 0; c < s[0].length; c++) {
        newS.push(s.map(row => row[c]).reverse());
      }
      s = newS;
    }
    return s;
  }, []);

  const canMove = useCallback((board, shape, x, y) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          const newX = x + c, newY = y + r;
          if (newX < 0 || newX >= 10 || newY >= 20) return false;
          if (newY >= 0 && board[newY][newX]) return false;
        }
      }
    }
    return true;
  }, []);

  const resetGame = useCallback(() => {
    setBoard(Array(20).fill(null).map(() => Array(10).fill(0)));
    setCurrent({ shape: Math.floor(Math.random() * 7), rotation: 0, x: 4, y: 0 });
    setScore(0);
    setLines(0);
    setLevel(1);
    setGameOver(false);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || gameOver || !started) return;

    const speed = Math.max(100, 400 - (level - 1) * 40);

    const drop = setInterval(() => {
      setCurrent(c => {
        const shape = getShape(c.shape, c.rotation);
        if (canMove(board, shape, c.x, c.y + 1)) {
          return { ...c, y: c.y + 1 };
        }

        const newBoard = board.map(row => [...row]);
        for (let r = 0; r < shape.length; r++) {
          for (let col = 0; col < shape[r].length; col++) {
            if (shape[r][col] && c.y + r >= 0) {
              newBoard[c.y + r][c.x + col] = c.shape + 1;
            }
          }
        }

        let cleared = 0;
        for (let r = 19; r >= 0; r--) {
          if (newBoard[r].every(cell => cell)) {
            newBoard.splice(r, 1);
            newBoard.unshift(Array(10).fill(0));
            cleared++;
            r++;
          }
        }

        if (cleared > 0) {
          sounds.clear();
          setLines(l => {
            const newLines = l + cleared;
            setLevel(Math.floor(newLines / 10) + 1);
            return newLines;
          });
          const points = [0, 100, 300, 500, 800][cleared] * level;
          setScore(s => s + points);
        } else {
          sounds.drop();
        }

        setBoard(newBoard);

        const newShape = Math.floor(Math.random() * 7);
        if (!canMove(newBoard, getShape(newShape, 0), 4, 0)) {
          setGameOver(true);
          sounds.gameOver();
        }
        return { shape: newShape, rotation: 0, x: 4, y: 0 };
      });
    }, speed);

    return () => clearInterval(drop);
  }, [isActive, gameOver, started, board, getShape, canMove, level]);

  const handleTap = (e) => {
    if (!started) {
      resetGame();
      return;
    }
    if (gameOver) {
      resetGame();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const shape = getShape(current.shape, current.rotation);

    if (x < rect.width / 3) {
      if (canMove(board, shape, current.x - 1, current.y)) {
        setCurrent(c => ({ ...c, x: c.x - 1 }));
        sounds.move();
      }
    } else if (x > rect.width * 2 / 3) {
      if (canMove(board, shape, current.x + 1, current.y)) {
        setCurrent(c => ({ ...c, x: c.x + 1 }));
        sounds.move();
      }
    } else {
      const rotated = getShape(current.shape, current.rotation + 1);
      if (canMove(board, rotated, current.x, current.y)) {
        setCurrent(c => ({ ...c, rotation: c.rotation + 1 }));
        sounds.rotate();
      }
    }
  };

  const shape = getShape(current.shape, current.rotation);

  // Render a 3D block
  const renderBlock = (colorIdx, isGhost = false) => {
    if (!colorIdx && !isGhost) return null;
    const color = blockColors[colorIdx - 1] || blockColors[0];

    return (
      <div style={{
        width: 18,
        height: 18,
        background: isGhost
          ? 'rgba(255,255,255,0.1)'
          : `linear-gradient(135deg, ${color.light} 0%, ${color.main} 50%, ${color.dark} 100%)`,
        borderRadius: 3,
        boxShadow: isGhost ? 'none' : `
          inset 2px 2px 4px rgba(255,255,255,0.4),
          inset -2px -2px 4px rgba(0,0,0,0.2),
          0 1px 2px rgba(0,0,0,0.3)
        `,
        border: isGhost ? '1px dashed rgba(255,255,255,0.2)' : 'none',
      }}>
        {!isGhost && (
          <div style={{
            width: 6,
            height: 6,
            background: 'rgba(255,255,255,0.5)',
            borderRadius: '50%',
            margin: 3,
          }} />
        )}
      </div>
    );
  };

  return (
    <div onClick={handleTap} className="game-container" style={{
      background: 'linear-gradient(180deg, #0a0a1a 0%, #1a1a3a 50%, #0f0f2a 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    }}>
      {/* Background grid effect */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `
          linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
        `,
        backgroundSize: '20px 20px',
        pointerEvents: 'none',
      }} />

      {/* HUD */}
      <div style={{
        display: 'flex',
        gap: 16,
        marginBottom: 12,
        zIndex: 1,
      }}>
        <div style={{
          background: 'rgba(0,0,0,0.6)',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid rgba(6,182,212,0.5)',
        }}>
          <span style={{ color: '#06b6d4', fontSize: 12, fontWeight: 'bold' }}>
            SCORE: {score}
          </span>
        </div>
        <div style={{
          background: 'rgba(0,0,0,0.6)',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid rgba(34,197,94,0.5)',
        }}>
          <span style={{ color: '#22c55e', fontSize: 12, fontWeight: 'bold' }}>
            LV {level}
          </span>
        </div>
        <div style={{
          background: 'rgba(0,0,0,0.6)',
          padding: '6px 12px',
          borderRadius: 8,
          border: '1px solid rgba(168,85,247,0.5)',
        }}>
          <span style={{ color: '#a855f7', fontSize: 12, fontWeight: 'bold' }}>
            {lines}
          </span>
        </div>
      </div>

      {/* Game board */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(10, 20px)',
        gap: 1,
        background: 'rgba(0,0,0,0.6)',
        padding: 6,
        borderRadius: 8,
        border: '3px solid',
        borderImage: 'linear-gradient(180deg, #06b6d4, #a855f7) 1',
        boxShadow: '0 0 30px rgba(6,182,212,0.2), inset 0 0 30px rgba(0,0,0,0.5)',
      }}>
        {board.map((row, r) => row.map((cell, c) => {
          let colorIdx = cell;
          let isCurrentPiece = false;

          // Check if this cell is part of the current piece
          for (let sr = 0; sr < shape.length; sr++) {
            for (let sc = 0; sc < shape[sr].length; sc++) {
              if (shape[sr][sc] && current.y + sr === r && current.x + sc === c) {
                colorIdx = current.shape + 1;
                isCurrentPiece = true;
              }
            }
          }

          return (
            <div key={`${r}-${c}`} style={{
              width: 20,
              height: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: colorIdx ? 'transparent' : 'rgba(255,255,255,0.02)',
              borderRadius: 2,
            }}>
              {colorIdx ? renderBlock(colorIdx) : null}
            </div>
          );
        }))}
      </div>

      {/* Controls hint */}
      <div style={{
        display: 'flex',
        gap: 8,
        marginTop: 12,
        color: '#666',
        fontSize: 10,
        zIndex: 1,
      }}>
        <span style={{ padding: '4px 12px', background: 'rgba(255,255,255,0.1)', borderRadius: 4 }}>LEFT</span>
        <span style={{ padding: '4px 12px', background: 'rgba(255,255,255,0.1)', borderRadius: 4 }}>ROTATE</span>
        <span style={{ padding: '4px 12px', background: 'rgba(255,255,255,0.1)', borderRadius: 4 }}>RIGHT</span>
      </div>

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#06b6d4',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(6,182,212,0.5)',
            }}>
              TETRIS
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
              {blockColors.map((c, i) => (
                <div key={i} style={{
                  width: 20,
                  height: 20,
                  background: `linear-gradient(135deg, ${c.light}, ${c.main}, ${c.dark})`,
                  borderRadius: 4,
                  boxShadow: `0 2px 8px ${c.main}`,
                }} />
              ))}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              CLEAR LINES TO SCORE!
            </div>
            <div style={{
              fontSize: 14,
              color: '#06b6d4',
              padding: '12px 24px',
              border: '2px solid #06b6d4',
              borderRadius: 8,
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
              marginBottom: 16,
            }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            <div style={{ fontSize: 14, color: '#a855f7', marginBottom: 8 }}>
              LINES: {lines}
            </div>
            <div style={{ fontSize: 12, color: '#22c55e', marginBottom: 16 }}>
              LEVEL {level}
            </div>
            <div style={{
              fontSize: 12,
              color: '#06b6d4',
              padding: '10px 20px',
              border: '2px solid #06b6d4',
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

export default Tetris;
