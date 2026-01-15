import React, { useState, useCallback, useEffect } from 'react';
import { sounds } from '../audio';

const Match3 = ({ isActive }) => {
  const gemColors = [
    { bg: 'linear-gradient(135deg, #ef4444, #dc2626)', glow: '#ef4444' },
    { bg: 'linear-gradient(135deg, #f97316, #ea580c)', glow: '#f97316' },
    { bg: 'linear-gradient(135deg, #facc15, #eab308)', glow: '#facc15' },
    { bg: 'linear-gradient(135deg, #22c55e, #16a34a)', glow: '#22c55e' },
    { bg: 'linear-gradient(135deg, #3b82f6, #2563eb)', glow: '#3b82f6' },
    { bg: 'linear-gradient(135deg, #a855f7, #9333ea)', glow: '#a855f7' }
  ];

  const createGrid = useCallback(() => {
    return Array(8).fill(null).map(() =>
      Array(8).fill(null).map(() => Math.floor(Math.random() * 6))
    );
  }, []);

  const [grid, setGrid] = useState(() => createGrid());
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(30);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [combo, setCombo] = useState(0);

  const resetGame = useCallback(() => {
    setGrid(createGrid());
    setSelected(null);
    setScore(0);
    setMoves(30);
    setCombo(0);
    setStarted(true);
    sounds.start();
  }, [createGrid]);

  const checkMatches = (g) => {
    const matched = new Set();
    // Horizontal
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 6; c++) {
        if (g[r][c] !== null && g[r][c] === g[r][c + 1] && g[r][c] === g[r][c + 2]) {
          matched.add(`${r},${c}`);
          matched.add(`${r},${c + 1}`);
          matched.add(`${r},${c + 2}`);
        }
      }
    }
    // Vertical
    for (let c = 0; c < 8; c++) {
      for (let r = 0; r < 6; r++) {
        if (g[r][c] !== null && g[r][c] === g[r + 1][c] && g[r][c] === g[r + 2][c]) {
          matched.add(`${r},${c}`);
          matched.add(`${r + 1},${c}`);
          matched.add(`${r + 2},${c}`);
        }
      }
    }
    return matched;
  };

  const handleClick = (r, c) => {
    if (!started || moves <= 0) return;

    if (!selected) {
      setSelected({ r, c });
      sounds.tap();
    } else {
      const dr = Math.abs(selected.r - r);
      const dc = Math.abs(selected.c - c);

      if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) {
        const newGrid = grid.map(row => [...row]);
        [newGrid[selected.r][selected.c], newGrid[r][c]] = [newGrid[r][c], newGrid[selected.r][selected.c]];

        const matches = checkMatches(newGrid);
        if (matches.size >= 3) {
          matches.forEach(key => {
            const [mr, mc] = key.split(',').map(Number);
            newGrid[mr][mc] = null;
          });

          const points = matches.size * 10 * (combo + 1);
          setScore(s => s + points);
          setCombo(c => c + 1);
          setMoves(m => m - 1);
          sounds.collect();

          // Gravity and refill
          setTimeout(() => {
            for (let col = 0; col < 8; col++) {
              const column = [];
              for (let row = 7; row >= 0; row--) {
                if (newGrid[row][col] !== null) column.push(newGrid[row][col]);
              }
              while (column.length < 8) column.push(Math.floor(Math.random() * 6));
              for (let row = 7; row >= 0; row--) newGrid[row][col] = column[7 - row];
            }
            setGrid([...newGrid]);

            // Check for cascades
            const newMatches = checkMatches(newGrid);
            if (newMatches.size >= 3) {
              sounds.powerUp();
            }
          }, 200);

          setGrid(newGrid);
        } else {
          setCombo(0);
          sounds.wrong();
        }
      }
      setSelected(null);
    }
  };

  useEffect(() => {
    if (moves <= 0 && started) {
      setBest(b => Math.max(b, score));
      sounds.gameOver();
    }
  }, [moves, started, score]);

  const handleContainerClick = () => {
    if (!started || moves <= 0) {
      resetGame();
    }
  };

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(135deg, #ec4899, #be185d)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#f472b6', marginBottom: 20 }}>MATCH 3</div>
            <div style={{
              display: 'flex',
              gap: 6,
              marginBottom: 20
            }}>
              {gemColors.slice(0, 4).map((gem, i) => (
                <div key={i} style={{
                  width: 28,
                  height: 28,
                  background: gem.bg,
                  borderRadius: 6,
                  boxShadow: `0 0 8px ${gem.glow}`
                }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              SWAP TO MATCH 3 OR MORE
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

      {started && (
        <>
          {/* Stats */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            padding: '0 16px',
            marginBottom: 8
          }}>
            <div style={{
              color: '#facc15',
              fontWeight: 'bold',
              fontSize: 20,
              background: 'rgba(0,0,0,0.3)',
              padding: '4px 12px',
              borderRadius: 4
            }}>
              {score}
            </div>
            <div style={{
              color: moves <= 5 ? '#ef4444' : 'white',
              fontWeight: 'bold',
              background: 'rgba(0,0,0,0.3)',
              padding: '4px 12px',
              borderRadius: 4
            }}>
              MOVES: {moves}
            </div>
          </div>

          {combo > 1 && (
            <div style={{
              color: '#facc15',
              fontSize: 16,
              fontWeight: 'bold',
              marginBottom: 4
            }}>
              {combo}x COMBO!
            </div>
          )}

          {/* Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 38px)',
            gap: 3,
            background: 'rgba(0,0,0,0.4)',
            padding: 6,
            borderRadius: 10
          }}>
            {grid.map((row, r) => row.map((gem, c) => (
              <div
                key={`${r}-${c}`}
                onClick={(e) => { e.stopPropagation(); handleClick(r, c); }}
                style={{
                  width: 38,
                  height: 38,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: gem !== null ? gemColors[gem].bg : 'transparent',
                  borderRadius: 8,
                  cursor: 'pointer',
                  boxShadow: selected?.r === r && selected?.c === c
                    ? '0 0 12px white, inset 0 0 8px rgba(255,255,255,0.5)'
                    : gem !== null ? `0 2px 4px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.3)` : 'none',
                  transform: selected?.r === r && selected?.c === c ? 'scale(1.1)' : 'scale(1)',
                  transition: 'all 0.15s'
                }}
              />
            )))}
          </div>
        </>
      )}

      {/* Game over overlay */}
      {moves <= 0 && started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#ef4444', marginBottom: 8 }}>NO MOVES LEFT!</div>
            <div style={{ fontSize: 32, fontWeight: 'bold', marginBottom: 8 }}>
              SCORE: {score}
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

export default Match3;
