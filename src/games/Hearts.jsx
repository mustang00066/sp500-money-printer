import React, { useState, useCallback, useEffect } from 'react';
import { sounds } from '../audio';

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const VALUES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const Hearts = ({ isActive }) => {
  const createDeck = () => {
    const deck = [];
    SUITS.forEach(suit => {
      VALUES.forEach((value, idx) => {
        deck.push({ suit, value, rank: idx });
      });
    });
    return deck.sort(() => Math.random() - 0.5);
  };

  const dealCards = useCallback(() => {
    const deck = createDeck();
    return {
      player: deck.slice(0, 13).sort((a, b) => {
        const suitOrder = SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
        return suitOrder !== 0 ? suitOrder : a.rank - b.rank;
      }),
      cpu1: deck.slice(13, 26),
      cpu2: deck.slice(26, 39),
      cpu3: deck.slice(39, 52)
    };
  }, []);

  const [hands, setHands] = useState(dealCards);
  const [trick, setTrick] = useState([]);
  const [scores, setScores] = useState({ player: 0, cpu1: 0, cpu2: 0, cpu3: 0 });
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [started, setStarted] = useState(false);
  const [roundOver, setRoundOver] = useState(false);
  const [heartsBroken, setHeartsBroken] = useState(false);
  const [leadSuit, setLeadSuit] = useState(null);

  const getSuitSymbol = (suit) => ({ hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' }[suit]);
  const isRed = (suit) => suit === 'hearts' || suit === 'diamonds';

  const getValidCards = useCallback((hand) => {
    if (trick.length === 0) {
      // Leading
      if (!heartsBroken) {
        const nonHearts = hand.filter(c => c.suit !== 'hearts');
        return nonHearts.length > 0 ? nonHearts : hand;
      }
      return hand;
    }
    // Following
    const matching = hand.filter(c => c.suit === leadSuit);
    return matching.length > 0 ? matching : hand;
  }, [trick, leadSuit, heartsBroken]);

  const playCard = (card, playerIdx) => {
    const playerKey = ['player', 'cpu1', 'cpu2', 'cpu3'][playerIdx];

    setHands(h => ({
      ...h,
      [playerKey]: h[playerKey].filter(c => !(c.suit === card.suit && c.value === card.value))
    }));

    if (trick.length === 0) {
      setLeadSuit(card.suit);
    }

    if (card.suit === 'hearts') {
      setHeartsBroken(true);
    }

    const newTrick = [...trick, { card, player: playerIdx }];
    setTrick(newTrick);

    if (newTrick.length === 4) {
      // Determine winner
      setTimeout(() => {
        const leadCards = newTrick.filter(t => t.card.suit === leadSuit);
        const winner = leadCards.reduce((best, curr) =>
          curr.card.rank > best.card.rank ? curr : best
        );

        // Calculate points
        let points = 0;
        newTrick.forEach(t => {
          if (t.card.suit === 'hearts') points += 1;
          if (t.card.suit === 'spades' && t.card.value === 'Q') points += 13;
        });

        const winnerKey = ['player', 'cpu1', 'cpu2', 'cpu3'][winner.player];
        setScores(s => ({ ...s, [winnerKey]: s[winnerKey] + points }));

        setTrick([]);
        setLeadSuit(null);
        setCurrentPlayer(winner.player);

        if (hands.player.length === 1) {
          setRoundOver(true);
          sounds.gameOver();
        } else {
          sounds.collect();
        }
      }, 800);
    } else {
      setCurrentPlayer((playerIdx + 1) % 4);
      sounds.tap();
    }
  };

  // CPU plays
  useEffect(() => {
    if (!started || roundOver || currentPlayer === 0 || trick.length === 4) return;

    const timer = setTimeout(() => {
      const cpuKey = ['player', 'cpu1', 'cpu2', 'cpu3'][currentPlayer];
      const hand = hands[cpuKey];
      const valid = getValidCards(hand);

      // Simple AI: play lowest valid card, or highest hearts/queen of spades to dump
      let card;
      if (trick.length > 0) {
        // Try to dump high point cards
        const pointCards = valid.filter(c => c.suit === 'hearts' || (c.suit === 'spades' && c.value === 'Q'));
        if (pointCards.length > 0 && valid.some(c => c.suit !== leadSuit)) {
          card = pointCards.reduce((h, c) => c.rank > h.rank ? c : h);
        } else {
          card = valid.reduce((l, c) => c.rank < l.rank ? c : l);
        }
      } else {
        card = valid.reduce((l, c) => c.rank < l.rank ? c : l);
      }

      playCard(card, currentPlayer);
    }, 600);

    return () => clearTimeout(timer);
  }, [currentPlayer, started, roundOver, hands, trick, getValidCards]);

  const handleCardClick = (card) => {
    if (!started || roundOver || currentPlayer !== 0) return;

    const valid = getValidCards(hands.player);
    if (!valid.some(c => c.suit === card.suit && c.value === card.value)) {
      sounds.wrong();
      return;
    }

    playCard(card, 0);
  };

  const resetGame = () => {
    setHands(dealCards());
    setTrick([]);
    setScores({ player: 0, cpu1: 0, cpu2: 0, cpu3: 0 });
    setCurrentPlayer(0);
    setRoundOver(false);
    setHeartsBroken(false);
    setLeadSuit(null);
    setStarted(true);
    sounds.start();
  };

  const renderCard = (card, onClick, small = false) => (
    <div onClick={onClick} style={{
      width: small ? 28 : 36,
      height: small ? 40 : 52,
      background: 'linear-gradient(135deg, #fff, #f0f0f0)',
      borderRadius: 4,
      border: '1px solid #333',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: small ? 10 : 12,
      fontWeight: 'bold',
      color: isRed(card.suit) ? '#dc2626' : '#1f2937',
      cursor: onClick ? 'pointer' : 'default',
      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
    }}>
      <span>{card.value}</span>
      <span style={{ fontSize: small ? 12 : 14 }}>{getSuitSymbol(card.suit)}</span>
    </div>
  );

  return (
    <div className="game-container" style={{
      background: 'linear-gradient(135deg, #166534 0%, #14532d 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '10px 0'
    }}>
      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: '#ef4444', marginBottom: 20 }}>HEARTS</div>
            <div style={{ fontSize: 48, marginBottom: 16 }}>♥</div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 16 }}>
              AVOID HEARTS AND QUEEN OF SPADES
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
          {/* Scores */}
          <div style={{ display: 'flex', gap: 16, fontSize: 10, color: 'white' }}>
            <span>You: {scores.player}</span>
            <span>CPU1: {scores.cpu1}</span>
            <span>CPU2: {scores.cpu2}</span>
            <span>CPU3: {scores.cpu3}</span>
          </div>

          {/* CPU hands (face down) */}
          <div style={{ display: 'flex', justifyContent: 'space-around', width: '100%', padding: '0 20px' }}>
            <div style={{ display: 'flex' }}>
              {hands.cpu1.slice(0, 5).map((_, i) => (
                <div key={i} style={{
                  width: 20,
                  height: 32,
                  background: 'linear-gradient(135deg, #1e40af, #1e3a8a)',
                  borderRadius: 3,
                  marginLeft: i > 0 ? -12 : 0,
                  border: '1px solid #333'
                }} />
              ))}
            </div>
            <div style={{ display: 'flex' }}>
              {hands.cpu3.slice(0, 5).map((_, i) => (
                <div key={i} style={{
                  width: 20,
                  height: 32,
                  background: 'linear-gradient(135deg, #1e40af, #1e3a8a)',
                  borderRadius: 3,
                  marginLeft: i > 0 ? -12 : 0,
                  border: '1px solid #333'
                }} />
              ))}
            </div>
          </div>

          {/* Trick area */}
          <div style={{
            width: 160,
            height: 120,
            background: 'rgba(0,0,0,0.2)',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            flexWrap: 'wrap'
          }}>
            {trick.map((t, i) => (
              <div key={i} style={{ position: 'relative' }}>
                {renderCard(t.card, null, true)}
                <div style={{
                  position: 'absolute',
                  bottom: -12,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  fontSize: 8,
                  color: '#888'
                }}>
                  {['You', 'CPU1', 'CPU2', 'CPU3'][t.player]}
                </div>
              </div>
            ))}
            {trick.length === 0 && (
              <span style={{ color: '#666', fontSize: 11 }}>
                {currentPlayer === 0 ? 'Your turn - play a card' : 'Waiting...'}
              </span>
            )}
          </div>

          {/* Player hand */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 4,
            maxWidth: '100%',
            padding: '0 8px'
          }}>
            {hands.player.map((card, i) => {
              const valid = getValidCards(hands.player);
              const isValid = currentPlayer === 0 && valid.some(c => c.suit === card.suit && c.value === card.value);
              return (
                <div key={i} style={{
                  opacity: currentPlayer === 0 ? (isValid ? 1 : 0.5) : 0.8,
                  transform: isValid ? 'translateY(-4px)' : 'none',
                  transition: 'all 0.2s'
                }}>
                  {renderCard(card, isValid ? () => handleCardClick(card) : null)}
                </div>
              );
            })}
          </div>
        </>
      )}

      {roundOver && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 24, color: scores.player <= Math.min(scores.cpu1, scores.cpu2, scores.cpu3) ? '#22c55e' : '#ef4444', marginBottom: 12 }}>
              {scores.player <= Math.min(scores.cpu1, scores.cpu2, scores.cpu3) ? 'YOU WIN!' : 'GAME OVER'}
            </div>
            <div style={{ fontSize: 14, color: '#888', marginBottom: 8 }}>
              Your score: {scores.player}
            </div>
            <div onClick={resetGame}
              style={{ fontSize: 14, color: '#4F4', padding: '12px 24px', border: '2px solid #4F4', cursor: 'pointer', marginTop: 12 }}>
              PLAY AGAIN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Hearts;
