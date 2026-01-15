import React, { useState, useCallback } from 'react';
import { sounds } from '../audio';

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const Solitaire = ({ isActive }) => {
  const createDeck = () => {
    const deck = [];
    SUITS.forEach(suit => {
      VALUES.forEach((value, idx) => {
        deck.push({ suit, value, num: idx + 1, faceUp: false });
      });
    });
    return deck.sort(() => Math.random() - 0.5);
  };

  const initGame = useCallback(() => {
    const deck = createDeck();
    const tableau = [[], [], [], [], [], [], []];
    let deckIdx = 0;

    for (let col = 0; col < 7; col++) {
      for (let row = col; row < 7; row++) {
        const card = deck[deckIdx++];
        card.faceUp = row === col;
        tableau[row].push(card);
      }
    }

    return {
      tableau,
      stock: deck.slice(deckIdx),
      waste: [],
      foundations: { hearts: [], diamonds: [], clubs: [], spades: [] }
    };
  }, []);

  const [game, setGame] = useState(initGame);
  const [selected, setSelected] = useState(null);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [moves, setMoves] = useState(0);

  const isRed = (suit) => suit === 'hearts' || suit === 'diamonds';

  const canStack = (card, target) => {
    if (!target) return card.num === 13;
    return isRed(card.suit) !== isRed(target.suit) && card.num === target.num - 1;
  };

  const canFoundation = (card, foundation) => {
    if (foundation.length === 0) return card.num === 1;
    const top = foundation[foundation.length - 1];
    return card.suit === top.suit && card.num === top.num + 1;
  };

  const checkWin = (founds) => {
    return Object.values(founds).every(f => f.length === 13);
  };

  const drawCard = () => {
    if (!started) { setStarted(true); sounds.start(); return; }
    setGame(g => {
      if (g.stock.length === 0) {
        if (g.waste.length === 0) return g;
        sounds.tap();
        return { ...g, stock: [...g.waste].reverse().map(c => ({ ...c, faceUp: false })), waste: [] };
      }
      const card = { ...g.stock[0], faceUp: true };
      sounds.flip();
      return { ...g, stock: g.stock.slice(1), waste: [...g.waste, card] };
    });
  };

  const selectCard = (source, colIdx, cardIdx) => {
    if (!started) { setStarted(true); sounds.start(); return; }
    if (won) return;

    if (selected) {
      // Try to move
      if (source === 'tableau' && selected.source === 'tableau') {
        setGame(g => {
          const cards = g.tableau[selected.colIdx].slice(selected.cardIdx);
          const targetCol = g.tableau[colIdx];
          const targetCard = targetCol[targetCol.length - 1];

          if (canStack(cards[0], targetCard)) {
            const newTableau = g.tableau.map((col, i) => {
              if (i === selected.colIdx) {
                const newCol = col.slice(0, selected.cardIdx);
                if (newCol.length > 0 && !newCol[newCol.length - 1].faceUp) {
                  newCol[newCol.length - 1] = { ...newCol[newCol.length - 1], faceUp: true };
                }
                return newCol;
              }
              if (i === colIdx) return [...col, ...cards];
              return col;
            });
            sounds.tap();
            setMoves(m => m + 1);
            setSelected(null);
            return { ...g, tableau: newTableau };
          }
          return g;
        });
      }
      setSelected(null);
      return;
    }

    if (source === 'tableau') {
      const col = game.tableau[colIdx];
      if (cardIdx >= 0 && col[cardIdx]?.faceUp) {
        setSelected({ source, colIdx, cardIdx });
        sounds.tap();
      }
    } else if (source === 'waste' && game.waste.length > 0) {
      setSelected({ source: 'waste' });
      sounds.tap();
    }
  };

  const moveToFoundation = (source, colIdx) => {
    if (!started || won) return;

    setGame(g => {
      let card, newState;

      if (source === 'waste' && g.waste.length > 0) {
        card = g.waste[g.waste.length - 1];
        if (canFoundation(card, g.foundations[card.suit])) {
          const newFounds = { ...g.foundations, [card.suit]: [...g.foundations[card.suit], card] };
          sounds.collect();
          setMoves(m => m + 1);
          if (checkWin(newFounds)) { setWon(true); sounds.victory(); }
          return { ...g, waste: g.waste.slice(0, -1), foundations: newFounds };
        }
      } else if (source === 'tableau') {
        const col = g.tableau[colIdx];
        if (col.length === 0) return g;
        card = col[col.length - 1];
        if (card.faceUp && canFoundation(card, g.foundations[card.suit])) {
          const newFounds = { ...g.foundations, [card.suit]: [...g.foundations[card.suit], card] };
          const newTableau = g.tableau.map((c, i) => {
            if (i !== colIdx) return c;
            const newCol = c.slice(0, -1);
            if (newCol.length > 0 && !newCol[newCol.length - 1].faceUp) {
              newCol[newCol.length - 1] = { ...newCol[newCol.length - 1], faceUp: true };
            }
            return newCol;
          });
          sounds.collect();
          setMoves(m => m + 1);
          if (checkWin(newFounds)) { setWon(true); sounds.victory(); }
          return { ...g, tableau: newTableau, foundations: newFounds };
        }
      }
      return g;
    });
    setSelected(null);
  };

  const resetGame = () => {
    setGame(initGame());
    setSelected(null);
    setWon(false);
    setMoves(0);
    setStarted(true);
    sounds.start();
  };

  const getSuitSymbol = (suit) => {
    const symbols = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
    return symbols[suit];
  };

  const renderCard = (card, isSelected, onClick, onDoubleClick) => (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      style={{
        width: 40,
        height: 56,
        background: card.faceUp ? 'linear-gradient(135deg, #fff, #f0f0f0)' : 'linear-gradient(135deg, #1e40af, #1e3a8a)',
        borderRadius: 4,
        border: isSelected ? '2px solid #22c55e' : '1px solid #333',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        fontWeight: 'bold',
        color: card.faceUp ? (isRed(card.suit) ? '#dc2626' : '#1f2937') : 'transparent',
        boxShadow: isSelected ? '0 0 8px #22c55e' : '0 2px 4px rgba(0,0,0,0.2)',
        cursor: 'pointer',
        userSelect: 'none'
      }}
    >
      {card.faceUp && (
        <>
          <span>{card.value}</span>
          <span style={{ fontSize: 14 }}>{getSuitSymbol(card.suit)}</span>
        </>
      )}
    </div>
  );

  return (
    <div className="game-container" style={{
      background: 'linear-gradient(135deg, #166534 0%, #14532d 100%)',
      padding: 8,
      overflow: 'hidden'
    }}>
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#22c55e', marginBottom: 20 }}>SOLITAIRE</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {['♠', '♥', '♦', '♣'].map((s, i) => (
                <div key={i} style={{
                  width: 32,
                  height: 44,
                  background: 'white',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  color: i === 1 || i === 2 ? '#dc2626' : '#1f2937'
                }}>{s}</div>
              ))}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 16 }}>
              STACK CARDS BY SUIT IN FOUNDATIONS
            </div>
            <div onClick={() => { setStarted(true); sounds.start(); }}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          {/* Top row: Stock, Waste, Foundations */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {/* Stock */}
              <div onClick={drawCard} style={{
                width: 40,
                height: 56,
                background: game.stock.length > 0 ? 'linear-gradient(135deg, #1e40af, #1e3a8a)' : 'rgba(255,255,255,0.1)',
                borderRadius: 4,
                border: '1px solid #333',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}>
                {game.stock.length === 0 && <span style={{ fontSize: 20, color: '#666' }}>↻</span>}
              </div>
              {/* Waste */}
              <div onClick={() => selectCard('waste')} onDoubleClick={() => moveToFoundation('waste')} style={{
                width: 40,
                height: 56,
                background: 'rgba(255,255,255,0.05)',
                borderRadius: 4,
                border: '1px dashed #444'
              }}>
                {game.waste.length > 0 && renderCard(
                  game.waste[game.waste.length - 1],
                  selected?.source === 'waste',
                  () => selectCard('waste'),
                  () => moveToFoundation('waste')
                )}
              </div>
            </div>

            {/* Foundations */}
            <div style={{ display: 'flex', gap: 4 }}>
              {SUITS.map(suit => (
                <div key={suit} style={{
                  width: 40,
                  height: 56,
                  background: 'rgba(255,255,255,0.1)',
                  borderRadius: 4,
                  border: '1px dashed #444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {game.foundations[suit].length > 0
                    ? renderCard(game.foundations[suit][game.foundations[suit].length - 1], false, () => {}, () => {})
                    : <span style={{ fontSize: 16, color: isRed(suit) ? 'rgba(220,38,38,0.3)' : 'rgba(255,255,255,0.2)' }}>
                        {getSuitSymbol(suit)}
                      </span>
                  }
                </div>
              ))}
            </div>
          </div>

          {/* Tableau */}
          <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
            {game.tableau.map((col, colIdx) => (
              <div key={colIdx} style={{ position: 'relative', width: 40, height: 300 }}
                   onClick={() => col.length === 0 && selectCard('tableau', colIdx, -1)}>
                {col.length === 0 && (
                  <div style={{
                    width: 40,
                    height: 56,
                    background: 'rgba(255,255,255,0.05)',
                    borderRadius: 4,
                    border: '1px dashed #444'
                  }} />
                )}
                {col.map((card, cardIdx) => (
                  <div key={cardIdx} style={{ position: 'absolute', top: cardIdx * 16 }}>
                    {renderCard(
                      card,
                      selected?.source === 'tableau' && selected.colIdx === colIdx && cardIdx >= selected.cardIdx,
                      () => selectCard('tableau', colIdx, cardIdx),
                      () => moveToFoundation('tableau', colIdx)
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Moves counter */}
          <div style={{ position: 'absolute', bottom: 60, left: 10, color: '#888', fontSize: 10 }}>
            Moves: {moves}
          </div>
        </>
      )}

      {won && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#22c55e', marginBottom: 12 }}>YOU WIN!</div>
            <div style={{ fontSize: 16, color: '#888', marginBottom: 16 }}>Moves: {moves}</div>
            <div onClick={resetGame}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer' }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Solitaire;
