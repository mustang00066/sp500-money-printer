import React, { useState, useCallback, useEffect } from 'react';
import { sounds } from '../audio';

const Sudoku = ({ isActive }) => {
  const generatePuzzle = useCallback(() => {
    // Pre-made puzzles with solutions
    const puzzles = [
      {
        puzzle: [
          [5, 3, 0, 0, 7, 0, 0, 0, 0],
          [6, 0, 0, 1, 9, 5, 0, 0, 0],
          [0, 9, 8, 0, 0, 0, 0, 6, 0],
          [8, 0, 0, 0, 6, 0, 0, 0, 3],
          [4, 0, 0, 8, 0, 3, 0, 0, 1],
          [7, 0, 0, 0, 2, 0, 0, 0, 6],
          [0, 6, 0, 0, 0, 0, 2, 8, 0],
          [0, 0, 0, 4, 1, 9, 0, 0, 5],
          [0, 0, 0, 0, 8, 0, 0, 7, 9],
        ],
        solution: [
          [5, 3, 4, 6, 7, 8, 9, 1, 2],
          [6, 7, 2, 1, 9, 5, 3, 4, 8],
          [1, 9, 8, 3, 4, 2, 5, 6, 7],
          [8, 5, 9, 7, 6, 1, 4, 2, 3],
          [4, 2, 6, 8, 5, 3, 7, 9, 1],
          [7, 1, 3, 9, 2, 4, 8, 5, 6],
          [9, 6, 1, 5, 3, 7, 2, 8, 4],
          [2, 8, 7, 4, 1, 9, 6, 3, 5],
          [3, 4, 5, 2, 8, 6, 1, 7, 9],
        ]
      },
      {
        puzzle: [
          [0, 0, 0, 2, 6, 0, 7, 0, 1],
          [6, 8, 0, 0, 7, 0, 0, 9, 0],
          [1, 9, 0, 0, 0, 4, 5, 0, 0],
          [8, 2, 0, 1, 0, 0, 0, 4, 0],
          [0, 0, 4, 6, 0, 2, 9, 0, 0],
          [0, 5, 0, 0, 0, 3, 0, 2, 8],
          [0, 0, 9, 3, 0, 0, 0, 7, 4],
          [0, 4, 0, 0, 5, 0, 0, 3, 6],
          [7, 0, 3, 0, 1, 8, 0, 0, 0],
        ],
        solution: [
          [4, 3, 5, 2, 6, 9, 7, 8, 1],
          [6, 8, 2, 5, 7, 1, 4, 9, 3],
          [1, 9, 7, 8, 3, 4, 5, 6, 2],
          [8, 2, 6, 1, 9, 5, 3, 4, 7],
          [3, 7, 4, 6, 8, 2, 9, 1, 5],
          [9, 5, 1, 7, 4, 3, 6, 2, 8],
          [5, 1, 9, 3, 2, 6, 8, 7, 4],
          [2, 4, 8, 9, 5, 7, 1, 3, 6],
          [7, 6, 3, 4, 1, 8, 2, 5, 9],
        ]
      },
      {
        puzzle: [
          [0, 2, 0, 6, 0, 8, 0, 0, 0],
          [5, 8, 0, 0, 0, 9, 7, 0, 0],
          [0, 0, 0, 0, 4, 0, 0, 0, 0],
          [3, 7, 0, 0, 0, 0, 5, 0, 0],
          [6, 0, 0, 0, 0, 0, 0, 0, 4],
          [0, 0, 8, 0, 0, 0, 0, 1, 3],
          [0, 0, 0, 0, 2, 0, 0, 0, 0],
          [0, 0, 9, 8, 0, 0, 0, 3, 6],
          [0, 0, 0, 3, 0, 6, 0, 9, 0],
        ],
        solution: [
          [1, 2, 3, 6, 7, 8, 9, 4, 5],
          [5, 8, 4, 2, 3, 9, 7, 6, 1],
          [9, 6, 7, 1, 4, 5, 3, 2, 8],
          [3, 7, 2, 4, 6, 1, 5, 8, 9],
          [6, 9, 1, 5, 8, 3, 2, 7, 4],
          [4, 5, 8, 7, 9, 2, 6, 1, 3],
          [8, 3, 6, 9, 2, 4, 1, 5, 7],
          [2, 1, 9, 8, 5, 7, 4, 3, 6],
          [7, 4, 5, 3, 1, 6, 8, 9, 2],
        ]
      }
    ];
    return puzzles[Math.floor(Math.random() * puzzles.length)];
  }, []);

  const [{ puzzle, solution }, setPuzzleData] = useState(() => generatePuzzle());
  const [board, setBoard] = useState(() => puzzle.map(row => [...row]));
  const [selected, setSelected] = useState(null);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [errors, setErrors] = useState([]);
  const [time, setTime] = useState(0);
  const [hints, setHints] = useState(3);

  useEffect(() => {
    if (!started || won || !isActive) return;
    const timer = setInterval(() => setTime(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, [started, won, isActive]);

  const isOriginal = (r, c) => puzzle[r][c] !== 0;

  const checkWin = useCallback((b) => {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (b[r][c] !== solution[r][c]) return false;
      }
    }
    return true;
  }, [solution]);

  const isValid = (r, c, num) => {
    return solution[r][c] === num;
  };

  const placeNumber = (num) => {
    if (!selected || isOriginal(selected.r, selected.c) || won) return;

    const newBoard = board.map(row => [...row]);
    newBoard[selected.r][selected.c] = num;
    setBoard(newBoard);

    if (num !== 0) {
      if (isValid(selected.r, selected.c, num)) {
        sounds.correct();
        setErrors(errors.filter(e => !(e.r === selected.r && e.c === selected.c)));

        if (checkWin(newBoard)) {
          setWon(true);
          sounds.victory();
        }
      } else {
        sounds.wrong();
        if (!errors.some(e => e.r === selected.r && e.c === selected.c)) {
          setErrors([...errors, { r: selected.r, c: selected.c }]);
        }
      }
    } else {
      sounds.tap();
      setErrors(errors.filter(e => !(e.r === selected.r && e.c === selected.c)));
    }
  };

  const useHint = () => {
    if (hints <= 0 || !selected || isOriginal(selected.r, selected.c) || won) return;

    const correctNum = solution[selected.r][selected.c];
    const newBoard = board.map(row => [...row]);
    newBoard[selected.r][selected.c] = correctNum;
    setBoard(newBoard);
    setHints(h => h - 1);
    setErrors(errors.filter(e => !(e.r === selected.r && e.c === selected.c)));
    sounds.powerUp();

    if (checkWin(newBoard)) {
      setWon(true);
      sounds.victory();
    }
  };

  const resetGame = () => {
    const newPuzzle = generatePuzzle();
    setPuzzleData(newPuzzle);
    setBoard(newPuzzle.puzzle.map(row => [...row]));
    setSelected(null);
    setWon(false);
    setErrors([]);
    setTime(0);
    setHints(3);
    setStarted(true);
    sounds.start();
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const isError = (r, c) => errors.some(e => e.r === r && e.c === c);
  const isSelected = (r, c) => selected?.r === r && selected?.c === c;
  const isSameNumber = (r, c) => selected && board[r][c] !== 0 && board[r][c] === board[selected.r][selected.c];
  const isSameRowCol = (r, c) => selected && (r === selected.r || c === selected.c);
  const isSameBox = (r, c) => selected && Math.floor(r / 3) === Math.floor(selected.r / 3) && Math.floor(c / 3) === Math.floor(selected.c / 3);

  return (
    <div
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0c1929 0%, #1e3a5f 50%, #1e3a8a 100%)',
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
          background: 'radial-gradient(circle, rgba(96,165,250,0.1) 0%, transparent 70%)',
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
              SUDOKU
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 32px)',
              gap: 4,
              marginBottom: 24
            }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                <div key={n} style={{
                  width: 32,
                  height: 32,
                  background: 'linear-gradient(180deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: 14,
                  fontWeight: 'bold',
                  borderRadius: 6,
                  boxShadow: '0 3px 0 #1e40af, 0 4px 8px rgba(0,0,0,0.3)',
                }}>{n}</div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              FILL THE GRID WITH 1-9
            </div>
            <div
              onClick={resetGame}
              style={{
                fontSize: 14,
                color: '#22c55e',
                padding: '14px 28px',
                border: '2px solid #22c55e',
                borderRadius: 8,
                cursor: 'pointer',
                boxShadow: '0 0 20px rgba(34,197,94,0.3)',
              }}
            >
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Timer and hints */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            maxWidth: 310,
            marginBottom: 12,
            padding: '0 4px'
          }}>
            <div style={{
              color: '#93c5fd',
              fontSize: 14,
              fontWeight: 'bold',
              background: 'linear-gradient(180deg, rgba(37,99,235,0.3), rgba(29,78,216,0.5))',
              padding: '8px 16px',
              borderRadius: 10,
              boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1)',
            }}>
              {formatTime(time)}
            </div>
            <div
              onClick={useHint}
              style={{
                color: hints > 0 ? '#fef08a' : '#666',
                fontSize: 12,
                fontWeight: 'bold',
                cursor: hints > 0 ? 'pointer' : 'default',
                padding: '8px 16px',
                background: hints > 0
                  ? 'linear-gradient(180deg, rgba(202,138,4,0.3), rgba(161,98,7,0.5))'
                  : 'rgba(0,0,0,0.3)',
                borderRadius: 10,
                boxShadow: hints > 0 ? '0 0 10px rgba(250,204,21,0.2)' : 'none',
              }}
            >
              HINT ({hints})
            </div>
          </div>

          {/* Board */}
          <div style={{
            background: 'linear-gradient(180deg, #0c1929, #1e293b)',
            padding: 6,
            borderRadius: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.05)'
          }}>
            {board.map((row, r) => (
              <div key={r} style={{ display: 'flex' }}>
                {row.map((cell, c) => {
                  const borderRight = c === 2 || c === 5 ? '2px solid #1e40af' : '1px solid #1e3a5f';
                  const borderBottom = r === 2 || r === 5 ? '2px solid #1e40af' : '1px solid #1e3a5f';

                  return (
                    <div
                      key={c}
                      onClick={() => !won && setSelected({ r, c })}
                      style={{
                        width: 32,
                        height: 32,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 16,
                        fontWeight: isOriginal(r, c) ? 'bold' : 'normal',
                        color: isError(r, c)
                          ? '#ef4444'
                          : isOriginal(r, c)
                            ? '#e0e7ff'
                            : '#60a5fa',
                        background: isSelected(r, c)
                          ? '#3b82f6'
                          : isSameNumber(r, c)
                            ? '#1e40af'
                            : isSameBox(r, c) || isSameRowCol(r, c)
                              ? '#1e3a5f'
                              : '#0f172a',
                        borderRight,
                        borderBottom,
                        cursor: 'pointer',
                        transition: 'background 0.1s'
                      }}
                    >
                      {cell !== 0 ? cell : ''}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Number pad */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 6,
            marginTop: 16,
            maxWidth: 290
          }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => (
              <button
                key={n}
                onClick={() => placeNumber(n)}
                disabled={won}
                style={{
                  width: 50,
                  height: 44,
                  background: n === 0
                    ? 'linear-gradient(180deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)'
                    : 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 10,
                  fontSize: 18,
                  fontWeight: 'bold',
                  cursor: won ? 'not-allowed' : 'pointer',
                  boxShadow: n === 0
                    ? '0 4px 0 #991b1b, 0 6px 8px rgba(0,0,0,0.3)'
                    : '0 4px 0 #1e40af, 0 6px 8px rgba(0,0,0,0.3)',
                  opacity: won ? 0.5 : 1,
                  textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                }}
              >
                {n === 0 ? 'X' : n}
              </button>
            ))}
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
              marginBottom: 16,
              textShadow: '0 0 20px rgba(34,197,94,0.5)',
              fontWeight: 'bold',
            }}>
              COMPLETED!
            </div>
            <div style={{
              fontSize: 24,
              color: '#93c5fd',
              marginBottom: 12,
              textShadow: '0 0 10px rgba(147,197,253,0.5)',
            }}>
              {formatTime(time)}
            </div>
            <div style={{
              fontSize: 14,
              color: '#fef08a',
              marginBottom: 20,
              background: 'rgba(0,0,0,0.3)',
              padding: '8px 16px',
              borderRadius: 8,
            }}>
              Hints used: {3 - hints}
            </div>
            <div
              onClick={resetGame}
              style={{
                fontSize: 14,
                color: '#60a5fa',
                padding: '12px 24px',
                border: '2px solid #60a5fa',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              NEW PUZZLE
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sudoku;
