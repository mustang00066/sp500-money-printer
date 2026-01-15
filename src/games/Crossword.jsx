import React, { useState, useCallback, useEffect } from 'react';
import { sounds } from '../audio';

const Crossword = ({ isActive }) => {
  const puzzles = [
    {
      grid: [
        ['C', 'A', 'T', '.', 'S'],
        ['.', '.', 'O', '.', 'U'],
        ['D', 'O', 'G', '.', 'N'],
        ['.', '.', '.', '.', '.'],
        ['R', 'U', 'N', '.', '.'],
      ],
      clues: {
        across: [
          { num: 1, clue: 'Feline pet', row: 0, col: 0, len: 3 },
          { num: 4, clue: 'Bright star', row: 0, col: 4, len: 1 },
          { num: 5, clue: 'Canine pet', row: 2, col: 0, len: 3 },
          { num: 7, clue: 'Move fast', row: 4, col: 0, len: 3 },
        ],
        down: [
          { num: 2, clue: 'Also, as well', row: 0, col: 2, len: 2 },
          { num: 3, clue: 'Celestial body giving light', row: 0, col: 4, len: 3 },
          { num: 6, clue: 'Perform an action', row: 2, col: 2, len: 1 },
        ]
      }
    },
    {
      grid: [
        ['H', 'A', 'T', '.', '.'],
        ['O', '.', 'O', 'N', 'E'],
        ['T', 'E', 'N', '.', '.'],
        ['.', '.', '.', '.', '.'],
        ['C', 'A', 'R', '.', '.'],
      ],
      clues: {
        across: [
          { num: 1, clue: 'Head covering', row: 0, col: 0, len: 3 },
          { num: 3, clue: 'Single unit', row: 1, col: 2, len: 3 },
          { num: 4, clue: 'Number after nine', row: 2, col: 0, len: 3 },
          { num: 6, clue: 'Vehicle with wheels', row: 4, col: 0, len: 3 },
        ],
        down: [
          { num: 1, clue: 'Warm, high temp', row: 0, col: 0, len: 3 },
          { num: 2, clue: 'Opposite of off', row: 0, col: 2, len: 3 },
          { num: 5, clue: 'Consume food', row: 2, col: 1, len: 1 },
        ]
      }
    },
    {
      grid: [
        ['S', 'E', 'A', '.', '.'],
        ['A', '.', 'N', 'O', 'W'],
        ['D', 'A', 'Y', '.', '.'],
        ['.', '.', '.', '.', '.'],
        ['B', 'E', 'D', '.', '.'],
      ],
      clues: {
        across: [
          { num: 1, clue: 'Ocean water', row: 0, col: 0, len: 3 },
          { num: 3, clue: 'At this moment', row: 1, col: 2, len: 3 },
          { num: 4, clue: '24 hours', row: 2, col: 0, len: 3 },
          { num: 6, clue: 'Sleep furniture', row: 4, col: 0, len: 3 },
        ],
        down: [
          { num: 1, clue: 'Unhappy', row: 0, col: 0, len: 3 },
          { num: 2, clue: 'Response word', row: 0, col: 2, len: 3 },
          { num: 5, clue: 'Letter before B', row: 2, col: 1, len: 1 },
        ]
      }
    }
  ];

  const [puzzleIdx] = useState(() => Math.floor(Math.random() * puzzles.length));
  const puzzle = puzzles[puzzleIdx];

  const [userGrid, setUserGrid] = useState(() =>
    puzzle.grid.map(row => row.map(c => c === '.' ? '.' : ''))
  );
  const [selected, setSelected] = useState({ row: 0, col: 0 });
  const [direction, setDirection] = useState('across');
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(true);

  const isBlocked = (r, c) => puzzle.grid[r]?.[c] === '.';

  const checkWin = useCallback((grid) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (puzzle.grid[r][c] !== '.' && grid[r][c] !== puzzle.grid[r][c]) {
          return false;
        }
      }
    }
    return true;
  }, [puzzle.grid]);

  const handleCellClick = (r, c) => {
    if (!started) {
      setStarted(true);
      sounds.start();
      return;
    }
    if (isBlocked(r, c) || won) return;

    if (selected.row === r && selected.col === c) {
      setDirection(d => d === 'across' ? 'down' : 'across');
      sounds.tap();
    } else {
      setSelected({ row: r, col: c });
      sounds.tap();
    }
  };

  const handleKeyInput = (key) => {
    if (won) return;

    const { row, col } = selected;
    if (isBlocked(row, col)) return;

    if (key === 'DEL') {
      const newGrid = userGrid.map(r => [...r]);
      newGrid[row][col] = '';
      setUserGrid(newGrid);
      sounds.tap();

      // Move back
      if (direction === 'across' && col > 0 && !isBlocked(row, col - 1)) {
        setSelected({ row, col: col - 1 });
      } else if (direction === 'down' && row > 0 && !isBlocked(row - 1, col)) {
        setSelected({ row: row - 1, col });
      }
      return;
    }

    const letter = key.toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return;

    const newGrid = userGrid.map(r => [...r]);
    newGrid[row][col] = letter;
    setUserGrid(newGrid);

    if (letter === puzzle.grid[row][col]) {
      sounds.correct();
    } else {
      sounds.tap();
    }

    if (checkWin(newGrid)) {
      setWon(true);
      sounds.victory();
      return;
    }

    // Move to next cell
    if (direction === 'across') {
      for (let c = col + 1; c < 5; c++) {
        if (!isBlocked(row, c)) {
          setSelected({ row, col: c });
          return;
        }
      }
    } else {
      for (let r = row + 1; r < 5; r++) {
        if (!isBlocked(r, col)) {
          setSelected({ row: r, col });
          return;
        }
      }
    }
  };

  const getClueNumber = (r, c) => {
    const all = [...puzzle.clues.across, ...puzzle.clues.down];
    const clue = all.find(cl => cl.row === r && cl.col === c);
    return clue?.num;
  };

  const getCurrentClue = () => {
    const { row, col } = selected;
    const clues = direction === 'across' ? puzzle.clues.across : puzzle.clues.down;

    for (const clue of clues) {
      const inRange = direction === 'across'
        ? row === clue.row && col >= clue.col && col < clue.col + clue.len
        : col === clue.col && row >= clue.row && row < clue.row + clue.len;

      if (inRange) return clue;
    }
    return null;
  };

  const currentClue = getCurrentClue();

  const keyboard = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL']
  ];

  const resetGame = () => {
    setUserGrid(puzzle.grid.map(row => row.map(c => c === '.' ? '.' : '')));
    setSelected({ row: 0, col: 0 });
    setDirection('across');
    setWon(false);
    setStarted(true);
    sounds.start();
  };

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingTop: 20
      }}
    >
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#a78bfa', marginBottom: 20 }}>CROSSWORD</div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 24px)',
              gap: 2,
              marginBottom: 20
            }}>
              {['C', 'A', 'T', '.', 'O', '.', 'D', 'O', 'G'].map((c, i) => (
                <div key={i} style={{
                  width: 24,
                  height: 24,
                  background: c === '.' ? '#1a1a2e' : '#2d2d44',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: 12,
                  borderRadius: 2
                }}>{c === '.' ? '' : c}</div>
              ))}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 16 }}>
              SOLVE THE WORD PUZZLE
            </div>
            <div
              onClick={() => { setStarted(true); sounds.start(); }}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}
            >
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Current clue display */}
          <div style={{
            background: 'rgba(167, 139, 250, 0.2)',
            padding: '8px 16px',
            borderRadius: 8,
            marginBottom: 12,
            minHeight: 36,
            display: 'flex',
            alignItems: 'center'
          }}>
            <span style={{ color: '#a78bfa', fontSize: 11 }}>
              {currentClue ? `${currentClue.num} ${direction.toUpperCase()}: ${currentClue.clue}` : 'Select a cell'}
            </span>
          </div>

          {/* Grid */}
          <div style={{
            background: '#0a0a14',
            padding: 4,
            borderRadius: 8,
            boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
          }}>
            {puzzle.grid.map((row, r) => (
              <div key={r} style={{ display: 'flex' }}>
                {row.map((cell, c) => {
                  const isSelected = selected.row === r && selected.col === c;
                  const clueNum = getClueNumber(r, c);
                  const userLetter = userGrid[r][c];
                  const isCorrect = userLetter === puzzle.grid[r][c];
                  const isHighlighted = currentClue && (
                    direction === 'across'
                      ? r === currentClue.row && c >= currentClue.col && c < currentClue.col + currentClue.len
                      : c === currentClue.col && r >= currentClue.row && r < currentClue.row + currentClue.len
                  );

                  return (
                    <div
                      key={c}
                      onClick={() => handleCellClick(r, c)}
                      style={{
                        width: 44,
                        height: 44,
                        background: cell === '.'
                          ? '#0a0a14'
                          : isSelected
                            ? '#7c3aed'
                            : isHighlighted
                              ? '#4c1d95'
                              : '#2d2d44',
                        border: cell === '.' ? 'none' : '1px solid #4a4a6a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        cursor: cell === '.' ? 'default' : 'pointer'
                      }}
                    >
                      {clueNum && (
                        <span style={{
                          position: 'absolute',
                          top: 2,
                          left: 3,
                          fontSize: 8,
                          color: '#888'
                        }}>{clueNum}</span>
                      )}
                      {cell !== '.' && (
                        <span style={{
                          fontSize: 20,
                          fontWeight: 'bold',
                          color: userLetter
                            ? isCorrect
                              ? '#22c55e'
                              : '#f87171'
                            : 'white'
                        }}>
                          {userLetter}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Clues */}
          <div style={{
            display: 'flex',
            gap: 16,
            marginTop: 12,
            maxWidth: 320,
            fontSize: 9,
            color: '#888'
          }}>
            <div>
              <div style={{ color: '#a78bfa', marginBottom: 4, fontSize: 10 }}>ACROSS</div>
              {puzzle.clues.across.map(c => (
                <div key={c.num} style={{ marginBottom: 2 }}>{c.num}. {c.clue}</div>
              ))}
            </div>
            <div>
              <div style={{ color: '#a78bfa', marginBottom: 4, fontSize: 10 }}>DOWN</div>
              {puzzle.clues.down.map(c => (
                <div key={c.num} style={{ marginBottom: 2 }}>{c.num}. {c.clue}</div>
              ))}
            </div>
          </div>

          {/* Keyboard */}
          <div style={{ marginTop: 12 }}>
            {keyboard.map((row, ri) => (
              <div key={ri} style={{ display: 'flex', gap: 3, justifyContent: 'center', marginBottom: 3 }}>
                {row.map(key => (
                  <button
                    key={key}
                    onClick={() => handleKeyInput(key)}
                    style={{
                      width: key === 'DEL' ? 44 : 28,
                      height: 32,
                      background: key === 'DEL' ? '#991b1b' : '#374151',
                      color: 'white',
                      border: 'none',
                      borderRadius: 4,
                      fontSize: key === 'DEL' ? 10 : 12,
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    {key}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Win overlay */}
      {won && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#22c55e', marginBottom: 20 }}>SOLVED!</div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 28px)',
              gap: 2,
              marginBottom: 20
            }}>
              {puzzle.grid.flat().map((c, i) => (
                <div key={i} style={{
                  width: 28,
                  height: 28,
                  background: c === '.' ? '#0a0a14' : '#22c55e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: 12,
                  fontWeight: 'bold',
                  borderRadius: 2
                }}>{c === '.' ? '' : c}</div>
              ))}
            </div>
            <div
              onClick={resetGame}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}
            >
              NEW PUZZLE
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Crossword;
