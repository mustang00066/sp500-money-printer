import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  GameErrorBoundary,
  FlappyBird, Snake, BrickBreaker, SpaceInvaders, EndlessRunner,
  ZombieHorde, TowerDefense, PacMan, MemoryMatch, WhackMole,
  TapCounter, BalloonPop, ReactionTime, SimonSays, TicTacToe,
  MathRush, ColorMatch, DodgeFalling, CatchFruit, TargetShoot,
  Pong, StackTower, Quiz, NumberSeq, Slots,
  PlatformJump, LightsOut, AsteroidDodge, WordScramble, GravitySwitch,
  CoinCollect, LaserDefense, Dirtbike, BubbleShooter, Tetris,
  Minesweeper, Game2048, Match3, Crossword, Sudoku,
  Checkers, ConnectFour, Hangman, WordSearch,
  PianoTiles, ColorSwitch, BallBounce, InfiniteShooter, BossRush,
  Solitaire, Hearts, Jumpman, FruitMerge, Chess, CrashIt, TapTapDash, KnifeHit,
  ZombieRush
} from './games';
import { initAudio, resumeAudio, sounds, toggleSound, toggleMusic } from './audio';

// Shuffle array helper
const shuffleArray = (arr) => {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// All 58 games
const allGames = [
  { name: 'Flappy Bird', component: FlappyBird },
  { name: 'Snake', component: Snake },
  { name: 'Brick Breaker', component: BrickBreaker },
  { name: 'Space Invaders', component: SpaceInvaders },
  { name: 'Endless Runner', component: EndlessRunner },
  { name: 'Zombie Horde', component: ZombieHorde },
  { name: 'Tower Defense', component: TowerDefense },
  { name: 'Pac-Man', component: PacMan },
  { name: 'Memory Match', component: MemoryMatch },
  { name: 'Whack-a-Mole', component: WhackMole },
  { name: 'Tap Counter', component: TapCounter },
  { name: 'Balloon Pop', component: BalloonPop },
  { name: 'Reaction Time', component: ReactionTime },
  { name: 'Simon Says', component: SimonSays },
  { name: 'Tic Tac Toe', component: TicTacToe },
  { name: 'Math Rush', component: MathRush },
  { name: 'Color Match', component: ColorMatch },
  { name: 'Dodge Falling', component: DodgeFalling },
  { name: 'Catch Fruit', component: CatchFruit },
  { name: 'Target Shoot', component: TargetShoot },
  { name: 'Pong', component: Pong },
  { name: 'Stack Tower', component: StackTower },
  { name: 'Quiz Game', component: Quiz },
  { name: 'Number Sequence', component: NumberSeq },
  { name: 'Slot Machine', component: Slots },
  { name: 'Platform Jump', component: PlatformJump },
  { name: 'Lights Out', component: LightsOut },
  { name: 'Asteroid Dodge', component: AsteroidDodge },
  { name: 'Word Scramble', component: WordScramble },
  { name: 'Gravity Switch', component: GravitySwitch },
  { name: 'Coin Collect', component: CoinCollect },
  { name: 'Laser Defense', component: LaserDefense },
  { name: 'Dirtbike', component: Dirtbike },
  { name: 'Bubble Shooter', component: BubbleShooter },
  { name: 'Tetris', component: Tetris },
  { name: 'Minesweeper', component: Minesweeper },
  { name: '2048', component: Game2048 },
  { name: 'Match 3', component: Match3 },
  { name: 'Crossword', component: Crossword },
  { name: 'Sudoku', component: Sudoku },
  { name: 'Checkers', component: Checkers },
  { name: 'Connect Four', component: ConnectFour },
  { name: 'Hangman', component: Hangman },
  { name: 'Word Search', component: WordSearch },
  { name: 'Piano Tiles', component: PianoTiles },
  { name: 'Color Switch', component: ColorSwitch },
  { name: 'Ball Bounce', component: BallBounce },
  { name: 'Infinite Shooter', component: InfiniteShooter },
  { name: 'Boss Rush', component: BossRush },
  { name: 'Solitaire', component: Solitaire },
  { name: 'Hearts', component: Hearts },
  { name: 'Jumpman', component: Jumpman },
  { name: 'Fruit Merge', component: FruitMerge },
  { name: 'Chess', component: Chess },
  { name: 'Crash It', component: CrashIt },
  { name: 'Tap Tap Dash', component: TapTapDash },
  { name: 'Knife Hit', component: KnifeHit },
  { name: 'Zombie Rush', component: ZombieRush },
];

function App() {
  const [games] = useState(() => shuffleArray(allGames));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showTutorial, setShowTutorial] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);

  // Touch tracking refs
  const touchStartY = useRef(0);
  const touchStartTime = useRef(0);
  const isSwipingRef = useRef(false);

  // Initialize audio
  const initializeAudio = useCallback(() => {
    initAudio();
    resumeAudio();
  }, []);

  // Navigate to specific game
  const navigateToGame = useCallback((newIndex) => {
    if (newIndex < 0 || newIndex >= games.length) return;
    initializeAudio();
    try { sounds.swipe(); } catch(e) {}
    setCurrentIndex(newIndex);
    setShowTutorial(false);
  }, [games.length, initializeAudio]);

  // Handle sound toggle
  const handleSoundToggle = (e) => {
    e.stopPropagation();
    e.preventDefault();
    initializeAudio();
    const newState = toggleSound();
    setSoundOn(newState);
  };

  // Handle music toggle
  const handleMusicToggle = (e) => {
    e.stopPropagation();
    e.preventDefault();
    initializeAudio();
    const newState = toggleMusic();
    setMusicOn(newState);
  };

  // Swipe zone handlers - these are for the dedicated swipe area
  const handleSwipeStart = useCallback((e) => {
    const touch = e.touches?.[0] || e;
    touchStartY.current = touch.clientY;
    touchStartTime.current = Date.now();
    isSwipingRef.current = true;
  }, []);

  const handleSwipeEnd = useCallback((e) => {
    if (!isSwipingRef.current) return;
    isSwipingRef.current = false;

    const touch = e.changedTouches?.[0] || e;
    const deltaY = touchStartY.current - touch.clientY;
    const deltaTime = Date.now() - touchStartTime.current;
    const velocity = Math.abs(deltaY) / deltaTime;

    // Swipe threshold: 50px or velocity > 0.3
    if (deltaY > 50 || (deltaY > 20 && velocity > 0.3)) {
      // Swipe up - next game
      navigateToGame(currentIndex + 1);
    } else if (deltaY < -50 || (deltaY < -20 && velocity > 0.3)) {
      // Swipe down - previous game
      navigateToGame(currentIndex - 1);
    }
  }, [currentIndex, navigateToGame]);

  // Dismiss tutorial
  const dismissTutorial = useCallback(() => {
    initializeAudio();
    try { sounds.start(); } catch(e) {}
    setShowTutorial(false);
  }, [initializeAudio]);

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      background: '#000',
      position: 'fixed',
      top: 0,
      left: 0
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        * {
          box-sizing: border-box;
          font-family: 'Press Start 2P', monospace;
          -webkit-tap-highlight-color: transparent;
        }
        .game-container {
          width: 100vw;
          height: 100vh;
          position: relative;
          overflow: hidden;
          user-select: none;
        }
        .overlay {
          position: absolute;
          inset: 0;
          background: rgba(0,0,0,0.85);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 50;
        }
        .overlay-content {
          text-align: center;
          color: white;
        }
      `}</style>

      {/* Current game - only render the active one */}
      <div style={{ width: '100vw', height: '100vh', position: 'relative', background: '#111' }}>
        {games[currentIndex] ? (
          <GameErrorBoundary key={`game-${currentIndex}`}>
            {React.createElement(games[currentIndex].component, { isActive: true })}
          </GameErrorBoundary>
        ) : (
          <div style={{ color: 'red', padding: 20, fontSize: 14 }}>
            No game at index {currentIndex}
          </div>
        )}
      </div>

      {/* Swipe detection zones - transparent overlays on left and right edges */}
      <div
        onTouchStart={handleSwipeStart}
        onTouchEnd={handleSwipeEnd}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 60,
          height: '100vh',
          zIndex: 500,
          background: 'transparent'
        }}
      />
      <div
        onTouchStart={handleSwipeStart}
        onTouchEnd={handleSwipeEnd}
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          width: 60,
          height: '100vh',
          zIndex: 500,
          background: 'transparent'
        }}
      />

      {/* Top swipe zone */}
      <div
        onTouchStart={handleSwipeStart}
        onTouchEnd={handleSwipeEnd}
        style={{
          position: 'fixed',
          top: 0,
          left: 60,
          right: 60,
          height: 80,
          zIndex: 500,
          background: 'transparent'
        }}
      />

      {/* Bottom swipe zone */}
      <div
        onTouchStart={handleSwipeStart}
        onTouchEnd={handleSwipeEnd}
        style={{
          position: 'fixed',
          bottom: 0,
          left: 60,
          right: 100,
          height: 100,
          zIndex: 500,
          background: 'transparent'
        }}
      />

      {/* Game indicator */}
      <div style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.9)',
        padding: '10px 20px',
        borderRadius: 25,
        color: '#4F4',
        fontSize: 10,
        zIndex: 1000,
        border: '2px solid #4F4',
        whiteSpace: 'nowrap'
      }}>
        {games[currentIndex]?.name} ({currentIndex + 1}/{games.length})
      </div>

      {/* Navigation buttons */}
      <div style={{
        position: 'fixed',
        top: '50%',
        right: 8,
        transform: 'translateY(-50%)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }}>
        <button
          onClick={() => navigateToGame(currentIndex - 1)}
          disabled={currentIndex === 0}
          style={{
            width: 44,
            height: 44,
            background: currentIndex > 0 ? '#22c55e' : '#333',
            borderRadius: '50%',
            border: 'none',
            color: 'white',
            fontSize: 18,
            cursor: currentIndex > 0 ? 'pointer' : 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          ▲
        </button>
        <button
          onClick={() => navigateToGame(currentIndex + 1)}
          disabled={currentIndex >= games.length - 1}
          style={{
            width: 44,
            height: 44,
            background: currentIndex < games.length - 1 ? '#22c55e' : '#333',
            borderRadius: '50%',
            border: 'none',
            color: 'white',
            fontSize: 18,
            cursor: currentIndex < games.length - 1 ? 'pointer' : 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          ▼
        </button>
      </div>

      {/* Audio controls */}
      <div style={{ position: 'fixed', top: 10, left: 10, zIndex: 1000, display: 'flex', gap: 8 }}>
        <button
          onClick={handleSoundToggle}
          style={{
            width: 40,
            height: 40,
            background: soundOn ? '#22c55e' : '#ef4444',
            borderRadius: '50%',
            border: 'none',
            color: 'white',
            fontSize: 16,
            cursor: 'pointer'
          }}
        >
          {soundOn ? '🔊' : '🔇'}
        </button>
        <button
          onClick={handleMusicToggle}
          style={{
            width: 40,
            height: 40,
            background: musicOn ? '#22c55e' : '#ef4444',
            borderRadius: '50%',
            border: 'none',
            color: 'white',
            fontSize: 16,
            cursor: 'pointer'
          }}
        >
          🎵
        </button>
      </div>

      {/* Tutorial overlay */}
      {showTutorial && (
        <div
          onClick={dismissTutorial}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            flexDirection: 'column'
          }}
        >
          <div style={{ color: '#FFD700', fontSize: 24, marginBottom: 30 }}>
            MINI GAMES
          </div>
          <div style={{ color: 'white', fontSize: 14, marginBottom: 30 }}>
            58 Games to Play!
          </div>
          <div style={{ color: '#4F4', fontSize: 12, marginBottom: 10 }}>
            👆 SWIPE UP = NEXT GAME
          </div>
          <div style={{ color: '#4AF', fontSize: 12, marginBottom: 10 }}>
            👇 SWIPE DOWN = PREV GAME
          </div>
          <div style={{ color: '#888', fontSize: 10, marginBottom: 20 }}>
            Use edges or buttons to navigate
          </div>
          <div style={{
            color: '#4F4',
            fontSize: 14,
            padding: '12px 24px',
            border: '2px solid #4F4',
            marginTop: 20
          }}>
            TAP TO START
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
