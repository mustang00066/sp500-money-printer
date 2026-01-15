import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const WordSearch = ({ isActive }) => {
  const wordLists = [
    ['CODE', 'GAME', 'PLAY', 'JUMP'],
    ['RUBY', 'JAVA', 'RUST', 'NODE'],
    ['LOOP', 'FUNC', 'DATA', 'TYPE'],
    ['PIXEL', 'SCORE', 'LEVEL', 'POWER']
  ];

  const [words, setWords] = useState([]);
  const [grid, setGrid] = useState([]);
  const [found, setFound] = useState(new Set());
  const [selected, setSelected] = useState([]);
  const [started, setStarted] = useState(false);
  const [wins, setWins] = useState(0);

  const createGrid = useCallback((wordList) => {
    const g = Array(8).fill(null).map(() => Array(8).fill(''));

    wordList.forEach(word => {
      let placed = false;
      let attempts = 0;

      while (!placed && attempts < 50) {
        const dir = Math.random() > 0.5 ? 'h' : 'v';
        const r = Math.floor(Math.random() * (dir === 'h' ? 8 : 8 - word.length));
        const c = Math.floor(Math.random() * (dir === 'h' ? 8 - word.length : 8));

        let canPlace = true;
        for (let i = 0; i < word.length; i++) {
          const checkR = dir === 'h' ? r : r + i;
          const checkC = dir === 'h' ? c + i : c;
          if (g[checkR][checkC] !== '' && g[checkR][checkC] !== word[i]) {
            canPlace = false;
            break;
          }
        }

        if (canPlace) {
          for (let i = 0; i < word.length; i++) {
            g[dir === 'h' ? r : r + i][dir === 'h' ? c + i : c] = word[i];
          }
          placed = true;
        }
        attempts++;
      }
    });

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (!g[r][c]) {
          g[r][c] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
        }
      }
    }

    return g;
  }, []);

  const resetGame = useCallback(() => {
    const wordList = wordLists[Math.floor(Math.random() * wordLists.length)];
    setWords(wordList);
    setGrid(createGrid(wordList));
    setFound(new Set());
    setSelected([]);
    setStarted(true);
    sounds.start();
  }, [createGrid]);

  const handleClick = (r, c) => {
    if (!started || found.size === words.length) return;

    const newSelected = [...selected, { r, c }];
    setSelected(newSelected);
    sounds.tap();

    const word = newSelected.map(s => grid[s.r][s.c]).join('');

    if (words.includes(word)) {
      setFound(new Set([...found, word]));
      setSelected([]);
      sounds.collect();

      if (found.size + 1 === words.length) {
        setWins(w => w + 1);
        sounds.levelUp();
      }
    } else if (newSelected.length >= 6) {
      setSelected([]);
      sounds.wrong();
    }
  };

  const handleContainerClick = (e) => {
    if (e.target === e.currentTarget && (!started || found.size === words.length)) {
      resetGame();
    }
  };

  const isSelected = (r, c) => selected.some(s => s.r === r && s.c === c);
  const isFoundLetter = (r, c) => {
    // Check if this cell is part of a found word
    for (const word of found) {
      // This is simplified - ideally we'd track positions
    }
    return false;
  };

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(135deg, #22c55e, #16a34a)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {!started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#86efac', marginBottom: 20 }}>WORD SEARCH</div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 24px)',
              gap: 3,
              marginBottom: 20
            }}>
              {['W', 'O', 'R', 'D', 'S', 'E', 'A', 'R', 'C', 'H', '!', '!', 'F', 'U', 'N', '!'].map((l, i) => (
                <div key={i} style={{
                  width: 24,
                  height: 24,
                  background: 'white',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: 12
                }}>
                  {l}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>
              TAP LETTERS TO SPELL WORDS
            </div>
            <div style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4' }}>
              TAP TO START
            </div>
            {wins > 0 && (
              <div style={{ fontSize: 12, color: '#facc15', marginTop: 12 }}>
                WINS: {wins}
              </div>
            )}
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Words to find */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 8,
            marginBottom: 12,
            maxWidth: 320
          }}>
            {words.map((w, i) => (
              <div key={i} style={{
                padding: '4px 12px',
                background: found.has(w)
                  ? 'linear-gradient(135deg, #4ade80, #22c55e)'
                  : 'rgba(255,255,255,0.9)',
                borderRadius: 4,
                fontWeight: 'bold',
                fontSize: 14,
                color: found.has(w) ? 'white' : '#333',
                textDecoration: found.has(w) ? 'line-through' : 'none',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }}>
                {w}
              </div>
            ))}
          </div>

          {/* Current selection */}
          {selected.length > 0 && (
            <div style={{
              color: 'white',
              fontWeight: 'bold',
              marginBottom: 8,
              background: 'rgba(0,0,0,0.3)',
              padding: '4px 12px',
              borderRadius: 4
            }}>
              {selected.map(s => grid[s.r][s.c]).join('')}
            </div>
          )}

          {/* Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 38px)',
            gap: 3,
            background: 'rgba(0,0,0,0.3)',
            padding: 8,
            borderRadius: 12
          }}>
            {grid.map((row, r) => row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                onClick={(e) => { e.stopPropagation(); handleClick(r, c); }}
                style={{
                  width: 38,
                  height: 38,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: 18,
                  background: isSelected(r, c)
                    ? 'linear-gradient(135deg, #fde047, #facc15)'
                    : 'linear-gradient(135deg, #ffffff, #f3f4f6)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  boxShadow: isSelected(r, c)
                    ? '0 0 10px #facc15'
                    : '0 2px 4px rgba(0,0,0,0.2)',
                  transform: isSelected(r, c) ? 'scale(1.05)' : 'scale(1)',
                  transition: 'all 0.1s'
                }}
              >
                {cell}
              </div>
            )))}
          </div>

          {/* Progress */}
          <div style={{
            color: 'white',
            marginTop: 12,
            fontWeight: 'bold',
            background: 'rgba(0,0,0,0.3)',
            padding: '6px 16px',
            borderRadius: 4
          }}>
            FOUND: {found.size}/{words.length}
          </div>
        </>
      )}

      {/* Win overlay */}
      {found.size === words.length && started && (
        <div className="overlay">
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#22c55e', marginBottom: 8 }}>ALL FOUND!</div>
            <div style={{ fontSize: 48, marginBottom: 8 }}>
              {words.length}/{words.length}
            </div>
            <div style={{ color: '#facc15', fontSize: 14, marginBottom: 8 }}>
              WINS: {wins}
            </div>
            <div style={{ fontSize: 10, marginTop: 12, color: '#888', padding: '8px 16px', border: '1px solid #888' }}>
              TAP TO PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WordSearch;
