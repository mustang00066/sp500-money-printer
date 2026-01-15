import React, { useState, useCallback, useEffect } from 'react';
import { sounds } from '../audio';

const ConnectFour = ({ isActive }) => {
  const [board, setBoard] = useState(Array(6).fill(null).map(() => Array(7).fill(null)));
  const [turn, setTurn] = useState('red');
  const [winner, setWinner] = useState(null);
  const [started, setStarted] = useState(false);
  const [winLine, setWinLine] = useState([]);
  const [vsAI, setVsAI] = useState(true);
  const [aiLevel, setAiLevel] = useState(1);
  const [playerWins, setPlayerWins] = useState(0);
  const [thinking, setThinking] = useState(false);

  const checkWin = (b, player) => {
    // Horizontal
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        if (b[r][c] === player && b[r][c + 1] === player && b[r][c + 2] === player && b[r][c + 3] === player) {
          return [[r, c], [r, c + 1], [r, c + 2], [r, c + 3]];
        }
      }
    }
    // Vertical
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 7; c++) {
        if (b[r][c] === player && b[r + 1][c] === player && b[r + 2][c] === player && b[r + 3][c] === player) {
          return [[r, c], [r + 1, c], [r + 2, c], [r + 3, c]];
        }
      }
    }
    // Diagonal down-right
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        if (b[r][c] === player && b[r + 1][c + 1] === player && b[r + 2][c + 2] === player && b[r + 3][c + 3] === player) {
          return [[r, c], [r + 1, c + 1], [r + 2, c + 2], [r + 3, c + 3]];
        }
      }
    }
    // Diagonal up-right
    for (let r = 3; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        if (b[r][c] === player && b[r - 1][c + 1] === player && b[r - 2][c + 2] === player && b[r - 3][c + 3] === player) {
          return [[r, c], [r - 1, c + 1], [r - 2, c + 2], [r - 3, c + 3]];
        }
      }
    }
    return null;
  };

  const getDropRow = (b, col) => {
    for (let r = 5; r >= 0; r--) {
      if (!b[r][col]) return r;
    }
    return -1;
  };

  const evaluateWindow = (window, player) => {
    const opponent = player === 'red' ? 'yellow' : 'red';
    const playerCount = window.filter(c => c === player).length;
    const opponentCount = window.filter(c => c === opponent).length;
    const emptyCount = window.filter(c => c === null).length;

    if (playerCount === 4) return 100;
    if (playerCount === 3 && emptyCount === 1) return 5;
    if (playerCount === 2 && emptyCount === 2) return 2;
    if (opponentCount === 3 && emptyCount === 1) return -4;
    return 0;
  };

  const evaluateBoard = useCallback((b, player) => {
    let score = 0;
    const centerCol = b.map(row => row[3]);
    score += centerCol.filter(c => c === player).length * 3;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const window = [b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]];
        score += evaluateWindow(window, player);
      }
    }

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 7; c++) {
        const window = [b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]];
        score += evaluateWindow(window, player);
      }
    }

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const window = [b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]];
        score += evaluateWindow(window, player);
      }
    }
    for (let r = 3; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const window = [b[r][c], b[r - 1][c + 1], b[r - 2][c + 2], b[r - 3][c + 3]];
        score += evaluateWindow(window, player);
      }
    }

    return score;
  }, []);

  const getValidCols = (b) => {
    return [0, 1, 2, 3, 4, 5, 6].filter(c => b[0][c] === null);
  };

  const minimax = useCallback((b, depth, alpha, beta, maximizing) => {
    const validCols = getValidCols(b);
    const redWin = checkWin(b, 'red');
    const yellowWin = checkWin(b, 'yellow');

    if (yellowWin) return maximizing ? -10000 : 10000;
    if (redWin) return maximizing ? 10000 : -10000;
    if (validCols.length === 0) return 0;
    if (depth === 0) return evaluateBoard(b, 'yellow');

    if (maximizing) {
      let maxEval = -Infinity;
      for (const col of validCols) {
        const row = getDropRow(b, col);
        const newBoard = b.map(r => [...r]);
        newBoard[row][col] = 'yellow';
        const eval_ = minimax(newBoard, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, eval_);
        alpha = Math.max(alpha, eval_);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const col of validCols) {
        const row = getDropRow(b, col);
        const newBoard = b.map(r => [...r]);
        newBoard[row][col] = 'red';
        const eval_ = minimax(newBoard, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, eval_);
        beta = Math.min(beta, eval_);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }, [evaluateBoard]);

  const getAIMove = useCallback((b) => {
    const validCols = getValidCols(b);
    if (validCols.length === 0) return -1;

    for (const col of validCols) {
      const row = getDropRow(b, col);
      const testBoard = b.map(r => [...r]);
      testBoard[row][col] = 'yellow';
      if (checkWin(testBoard, 'yellow')) return col;
    }

    for (const col of validCols) {
      const row = getDropRow(b, col);
      const testBoard = b.map(r => [...r]);
      testBoard[row][col] = 'red';
      if (checkWin(testBoard, 'red')) return col;
    }

    const depth = Math.min(aiLevel, 4);
    const randomness = Math.max(0, 5 - aiLevel) * 0.15;

    let bestCol = validCols[0];
    let bestScore = -Infinity;

    for (const col of validCols) {
      const row = getDropRow(b, col);
      const newBoard = b.map(r => [...r]);
      newBoard[row][col] = 'yellow';
      let score = minimax(newBoard, depth, -Infinity, Infinity, false);
      score += (Math.random() - 0.5) * randomness * 100;

      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
    }

    return bestCol;
  }, [aiLevel, minimax]);

  const resetGame = useCallback(() => {
    setBoard(Array(6).fill(null).map(() => Array(7).fill(null)));
    setTurn('red');
    setWinner(null);
    setWinLine([]);
    setStarted(true);
    setThinking(false);
    sounds.start();
  }, []);

  const drop = useCallback((col) => {
    if (!started || winner || thinking) return;
    if (vsAI && turn === 'yellow') return;

    const row = getDropRow(board, col);
    if (row === -1) return;

    const newBoard = board.map(r => [...r]);
    newBoard[row][col] = turn;
    setBoard(newBoard);
    sounds.tap();

    const winResult = checkWin(newBoard, turn);
    if (winResult) {
      setWinner(turn);
      setWinLine(winResult);
      if (turn === 'red' && vsAI) {
        setPlayerWins(w => w + 1);
        setAiLevel(l => Math.min(l + 1, 5));
        sounds.victory();
      } else {
        if (vsAI) setAiLevel(l => Math.max(l - 1, 1));
        sounds.levelUp();
      }
    } else {
      setTurn(turn === 'red' ? 'yellow' : 'red');
    }
  }, [started, winner, thinking, vsAI, turn, board]);

  useEffect(() => {
    if (!started || winner || !vsAI || turn !== 'yellow') return;

    setThinking(true);
    const timer = setTimeout(() => {
      const col = getAIMove(board);
      if (col >= 0) {
        const row = getDropRow(board, col);
        const newBoard = board.map(r => [...r]);
        newBoard[row][col] = 'yellow';
        setBoard(newBoard);
        sounds.tap();

        const winResult = checkWin(newBoard, 'yellow');
        if (winResult) {
          setWinner('yellow');
          setWinLine(winResult);
          setAiLevel(l => Math.max(l - 1, 1));
          sounds.gameOver();
        } else {
          setTurn('red');
        }
      }
      setThinking(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [started, winner, vsAI, turn, board, getAIMove]);

  const handleContainerClick = () => {
    if (!started || winner) {
      resetGame();
    }
  };

  const isWinCell = (r, c) => winLine.some(([wr, wc]) => wr === r && wc === c);

  // Render 3D chip
  const renderChip = (color, isWin = false) => {
    if (!color) return null;

    const isRed = color === 'red';
    return (
      <div style={{
        width: 36,
        height: 36,
        borderRadius: '50%',
        background: isRed
          ? 'radial-gradient(circle at 35% 35%, #fca5a5 0%, #ef4444 40%, #b91c1c 80%, #7f1d1d 100%)'
          : 'radial-gradient(circle at 35% 35%, #fef9c3 0%, #facc15 40%, #ca8a04 80%, #713f12 100%)',
        boxShadow: isWin
          ? `0 0 20px ${isRed ? '#ef4444' : '#facc15'}, 0 0 40px ${isRed ? '#ef4444' : '#facc15'}, inset -4px -4px 8px rgba(0,0,0,0.3), inset 2px 2px 4px rgba(255,255,255,0.5)`
          : 'inset -4px -4px 8px rgba(0,0,0,0.3), inset 2px 2px 4px rgba(255,255,255,0.5), 0 4px 8px rgba(0,0,0,0.3)',
        position: 'relative',
      }}>
        {/* Shine effect */}
        <div style={{
          position: 'absolute',
          top: 4,
          left: 6,
          width: 10,
          height: 6,
          background: 'rgba(255,255,255,0.4)',
          borderRadius: '50%',
          transform: 'rotate(-30deg)',
        }} />
      </div>
    );
  };

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #0c4a6e 0%, #0369a1 50%, #0284c7 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Decorative elements */}
      {[...Array(15)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `${(i * 41) % 100}%`,
          top: `${(i * 67) % 100}%`,
          width: 4,
          height: 4,
          background: 'rgba(255,255,255,0.1)',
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
            }}>
              CONNECT FOUR
            </div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
              {renderChip('red')}
              <div style={{ color: '#666', fontSize: 20, display: 'flex', alignItems: 'center' }}>VS</div>
              {renderChip('yellow')}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 16 }}>
              AI Level: {aiLevel} | Wins: {playerWins}
            </div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <div onClick={(e) => { e.stopPropagation(); setVsAI(true); resetGame(); }}
                style={{
                  fontSize: 14,
                  color: vsAI ? '#22c55e' : '#888',
                  padding: '12px 24px',
                  border: `2px solid ${vsAI ? '#22c55e' : '#888'}`,
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: vsAI ? 'rgba(34,197,94,0.1)' : 'transparent',
                }}>
                VS CPU
              </div>
              <div onClick={(e) => { e.stopPropagation(); setVsAI(false); resetGame(); }}
                style={{
                  fontSize: 14,
                  color: !vsAI ? '#22c55e' : '#888',
                  padding: '12px 24px',
                  border: `2px solid ${!vsAI ? '#22c55e' : '#888'}`,
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: !vsAI ? 'rgba(34,197,94,0.1)' : 'transparent',
                }}>
                2 PLAYERS
              </div>
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Turn indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: 16,
            background: 'rgba(0,0,0,0.4)',
            padding: '10px 20px',
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          }}>
            <div style={{ transform: 'scale(0.7)' }}>
              {renderChip(turn)}
            </div>
            <span style={{ color: 'white', fontWeight: 'bold', fontSize: 14 }}>
              {winner ? `${winner.toUpperCase()} WINS!` : (thinking ? 'AI THINKING...' : (turn === 'red' ? 'YOUR TURN' : (vsAI ? 'AI TURN' : "YELLOW'S TURN")))}
            </span>
            {vsAI && <span style={{ color: '#888', fontSize: 11, marginLeft: 8 }}>Lvl {aiLevel}</span>}
          </div>

          {/* Game board */}
          <div style={{
            background: 'linear-gradient(180deg, #1d4ed8 0%, #2563eb 50%, #3b82f6 100%)',
            padding: 12,
            borderRadius: 16,
            boxShadow: '0 8px 32px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.2)',
            border: '4px solid #1e40af',
          }}>
            {/* Drop buttons */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {[0, 1, 2, 3, 4, 5, 6].map(c => (
                <button
                  key={c}
                  onClick={(e) => { e.stopPropagation(); drop(c); }}
                  disabled={winner || thinking}
                  style={{
                    width: 40,
                    height: 32,
                    background: winner || thinking
                      ? 'linear-gradient(180deg, #4b5563, #374151)'
                      : 'linear-gradient(180deg, #60a5fa, #3b82f6)',
                    border: 'none',
                    borderRadius: 8,
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: 18,
                    cursor: winner || thinking ? 'not-allowed' : 'pointer',
                    boxShadow: winner || thinking ? 'none' : '0 3px 6px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.3)',
                  }}
                >
                  ▼
                </button>
              ))}
            </div>

            {/* Board grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 40px)', gap: 6 }}>
              {board.map((row, r) => row.map((cell, c) => (
                <div
                  key={`${r}-${c}`}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: cell
                      ? 'transparent'
                      : 'radial-gradient(circle at 50% 50%, #1e3a8a 0%, #172554 100%)',
                    boxShadow: cell
                      ? 'none'
                      : 'inset 0 4px 8px rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {renderChip(cell, isWinCell(r, c))}
                </div>
              )))}
            </div>
          </div>
        </>
      )}

      {/* Winner overlay */}
      {winner && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 32,
              color: winner === 'red' ? '#22c55e' : '#facc15',
              marginBottom: 16,
              textShadow: `0 0 20px ${winner === 'red' ? 'rgba(34,197,94,0.5)' : 'rgba(250,204,21,0.5)'}`,
            }}>
              {vsAI ? (winner === 'red' ? 'YOU WIN!' : 'AI WINS!') : `${winner.toUpperCase()} WINS!`}
            </div>
            {vsAI && (
              <div style={{ fontSize: 12, color: '#888', marginBottom: 12 }}>
                {winner === 'red' ? `AI Level increased to ${Math.min(aiLevel + 1, 5)}!` : `AI Level decreased to ${Math.max(aiLevel - 1, 1)}`}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {[0, 1, 2, 3].map(i => (
                <div key={i} style={{ transform: 'scale(0.8)' }}>
                  {renderChip(winner, true)}
                </div>
              ))}
            </div>
            <div style={{
              fontSize: 14,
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
    </div>
  );
};

export default ConnectFour;
