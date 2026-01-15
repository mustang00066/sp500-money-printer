import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const Minesweeper = ({ isActive }) => {
  const size = 8, mines = 10;

  const createBoard = useCallback(() => {
    const b = Array(size).fill(null).map(() =>
      Array(size).fill(null).map(() => ({ mine: false, revealed: false, flag: false, count: 0 }))
    );
    let placed = 0;
    while (placed < mines) {
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);
      if (!b[r][c].mine) {
        b[r][c] = { ...b[r][c], mine: true };
        placed++;
      }
    }
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && b[nr][nc].mine) count++;
          }
        }
        b[r][c] = { ...b[r][c], count };
      }
    }
    return b;
  }, []);

  const [board, setBoard] = useState(() => createBoard());
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [flags, setFlags] = useState(0);

  const resetGame = useCallback(() => {
    setBoard(createBoard());
    setGameOver(false);
    setWon(false);
    setRevealed(0);
    setFlags(0);
    setStarted(true);
    sounds.start();
  }, [createBoard]);

  const reveal = (r, c) => {
    if (!started || gameOver || won || board[r][c].revealed || board[r][c].flag) return;

    if (board[r][c].mine) {
      setGameOver(true);
      sounds.gameOver();
      // Reveal all mines
      setBoard(b => b.map(row => row.map(cell => cell.mine ? { ...cell, revealed: true } : cell)));
      return;
    }

    const newBoard = board.map(row => row.map(cell => ({ ...cell })));
    let revealedCount = 0;

    const flood = (row, col) => {
      if (row < 0 || row >= size || col < 0 || col >= size) return;
      if (newBoard[row][col].revealed || newBoard[row][col].mine || newBoard[row][col].flag) return;
      newBoard[row][col].revealed = true;
      revealedCount++;
      if (newBoard[row][col].count === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            flood(row + dr, col + dc);
          }
        }
      }
    };

    flood(r, c);
    setBoard(newBoard);
    setRevealed(prev => prev + revealedCount);
    sounds.tap();

    const unrevealed = newBoard.flat().filter(cell => !cell.revealed && !cell.mine).length;
    if (unrevealed === 0) {
      setWon(true);
      sounds.levelUp();
    }
  };

  const toggleFlag = (e, r, c) => {
    e.preventDefault();
    if (!started || gameOver || won || board[r][c].revealed) return;

    const newBoard = board.map(row => row.map(cell => ({ ...cell })));
    newBoard[r][c].flag = !newBoard[r][c].flag;
    setBoard(newBoard);
    setFlags(prev => newBoard[r][c].flag ? prev + 1 : prev - 1);
    sounds.tap();
  };

  const handleClick = () => {
    if (!started || gameOver || won) {
      resetGame();
    }
  };

  const cellColors = ['transparent', '#3b82f6', '#22c55e', '#ef4444', '#7c3aed', '#b91c1c', '#0891b2', '#111', '#666'];

  // 3D cell style for unrevealed cells
  const getCellStyle = (cell) => {
    if (cell.revealed) {
      if (cell.mine) {
        return {
          background: 'radial-gradient(circle at 40% 40%, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)',
          boxShadow: '0 0 15px rgba(239,68,68,0.6), inset 2px 2px 4px rgba(255,255,255,0.2)',
        };
      }
      return {
        background: 'linear-gradient(180deg, #e5e7eb 0%, #d1d5db 50%, #9ca3af 100%)',
        boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.1)',
      };
    }
    return {
      background: 'linear-gradient(180deg, #9ca3af 0%, #6b7280 50%, #4b5563 100%)',
      boxShadow: '0 4px 0 #374151, 0 6px 8px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.2)',
    };
  };

  return (
    <div
      onClick={handleClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #1e293b 0%, #334155 50%, #475569 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {/* Background decoration */}
      {[...Array(8)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 40) % 100}%`,
          top: `${(i * 35) % 100}%`,
          width: 60,
          height: 60,
          background: 'radial-gradient(circle, rgba(100,116,139,0.2) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#60a5fa',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(96,165,250,0.5)',
              fontWeight: 'bold',
            }}>
              MINESWEEPER
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 6,
              marginBottom: 24
            }}>
              {[0, 1, 0, 1, 'X', 1, 0, 1, 0].map((v, i) => (
                <div key={i} style={{
                  width: 36,
                  height: 36,
                  background: v === 'X'
                    ? 'radial-gradient(circle at 40% 40%, #fca5a5, #ef4444, #b91c1c)'
                    : 'linear-gradient(180deg, #9ca3af, #6b7280, #4b5563)',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: 14,
                  fontWeight: 'bold',
                  boxShadow: v === 'X'
                    ? '0 0 10px rgba(239,68,68,0.5)'
                    : '0 3px 0 #374151, inset 0 2px 4px rgba(255,255,255,0.2)',
                }}>
                  {v === 'X' ? '💣' : v || ''}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              FIND ALL SAFE SQUARES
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

      {started && (
        <>
          {/* Stats */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            padding: '0 16px',
            marginBottom: 12
          }}>
            <div style={{
              color: '#fca5a5',
              fontWeight: 'bold',
              background: 'linear-gradient(180deg, rgba(185,28,28,0.3), rgba(127,29,29,0.5))',
              padding: '8px 16px',
              borderRadius: 12,
              boxShadow: '0 0 10px rgba(239,68,68,0.2)',
              border: '1px solid rgba(239,68,68,0.3)',
            }}>
              💣 {mines - flags}
            </div>
            <div style={{
              color: '#93c5fd',
              fontWeight: 'bold',
              background: 'linear-gradient(180deg, rgba(37,99,235,0.3), rgba(29,78,216,0.5))',
              padding: '8px 16px',
              borderRadius: 12,
              boxShadow: '0 0 10px rgba(96,165,250,0.2)',
              border: '1px solid rgba(96,165,250,0.3)',
            }}>
              {revealed}/{size * size - mines}
            </div>
          </div>

          <div style={{
            fontSize: 11,
            color: '#94a3b8',
            marginBottom: 12,
            background: 'rgba(0,0,0,0.3)',
            padding: '6px 14px',
            borderRadius: 6,
          }}>
            Long press to flag
          </div>

          {/* Board */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${size}, 36px)`,
            gap: 4,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.5), rgba(0,0,0,0.7))',
            padding: 12,
            borderRadius: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.05)',
          }}>
            {board.map((row, r) => row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                onClick={(e) => { e.stopPropagation(); reveal(r, c); }}
                onContextMenu={(e) => toggleFlag(e, r, c)}
                onTouchStart={(e) => {
                  const timer = setTimeout(() => toggleFlag(e, r, c), 500);
                  e.target.touchTimer = timer;
                }}
                onTouchEnd={(e) => {
                  clearTimeout(e.target.touchTimer);
                }}
                style={{
                  width: 36,
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  ...getCellStyle(cell),
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: cell.mine ? 18 : 16,
                  color: cellColors[cell.count],
                  textShadow: cell.count ? '0 1px 2px rgba(0,0,0,0.3)' : 'none',
                  transition: 'all 0.15s'
                }}
              >
                {cell.flag && !cell.revealed ? '🚩' :
                  cell.revealed ? (cell.mine ? '💣' : (cell.count || '')) : ''}
              </div>
            )))}
          </div>
        </>
      )}

      {/* Win overlay */}
      {won && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#22c55e',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
              fontWeight: 'bold',
            }}>
              YOU WIN!
            </div>
            <div style={{ fontSize: 18, marginBottom: 12, color: '#d1fae5' }}>
              All mines found!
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

      {/* Game over overlay */}
      {gameOver && !won && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: '#ef4444',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(239,68,68,0.5)',
              fontWeight: 'bold',
            }}>
              BOOM!
            </div>
            <div style={{
              width: 60,
              height: 60,
              background: 'radial-gradient(circle at 40% 40%, #fca5a5, #ef4444, #b91c1c)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              marginBottom: 16,
              boxShadow: '0 0 30px rgba(239,68,68,0.6)',
            }}>
              💣
            </div>
            <div style={{ fontSize: 16, marginBottom: 12, color: '#fca5a5' }}>
              You hit a mine!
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

export default Minesweeper;
