// Export shared components
export { GameErrorBoundary, PixelSprite } from './shared.jsx';

// Export all 58 games
export { default as FlappyBird } from './FlappyBird.jsx';
export { default as Snake } from './Snake.jsx';
export { default as BrickBreaker } from './BrickBreaker.jsx';
export { default as SpaceInvaders } from './SpaceInvaders.jsx';
export { default as EndlessRunner } from './EndlessRunner.jsx';
export { default as ZombieHorde } from './ZombieHorde.jsx';
export { default as TowerDefense } from './TowerDefense.jsx';
export { default as PacMan } from './PacMan.jsx';
export { default as MemoryMatch } from './MemoryMatch.jsx';
export { default as WhackMole } from './WhackMole.jsx';
export { default as TapCounter } from './TapCounter.jsx';
export { default as BalloonPop } from './BalloonPop.jsx';
export { default as ReactionTime } from './ReactionTime.jsx';
export { default as SimonSays } from './SimonSays.jsx';
export { default as TicTacToe } from './TicTacToe.jsx';
export { default as MathRush } from './MathRush.jsx';
export { default as ColorMatch } from './ColorMatch.jsx';
export { default as DodgeFalling } from './DodgeFalling.jsx';
export { default as CatchFruit } from './CatchFruit.jsx';
export { default as TargetShoot } from './TargetShoot.jsx';
export { default as Pong } from './Pong.jsx';
export { default as StackTower } from './StackTower.jsx';
export { default as Quiz } from './Quiz.jsx';
export { default as NumberSeq } from './NumberSeq.jsx';
export { default as Slots } from './Slots.jsx';
export { default as PlatformJump } from './PlatformJump.jsx';
export { default as LightsOut } from './LightsOut.jsx';
export { default as AsteroidDodge } from './AsteroidDodge.jsx';
export { default as WordScramble } from './WordScramble.jsx';
export { default as GravitySwitch } from './GravitySwitch.jsx';
export { default as CoinCollect } from './CoinCollect.jsx';
export { default as LaserDefense } from './LaserDefense.jsx';
export { default as Dirtbike } from './Dirtbike.jsx';
export { default as BubbleShooter } from './BubbleShooter.jsx';
export { default as Tetris } from './Tetris.jsx';
export { default as Minesweeper } from './Minesweeper.jsx';
export { default as Game2048 } from './Game2048.jsx';
export { default as Match3 } from './Match3.jsx';
export { default as Crossword } from './Crossword.jsx';
export { default as Sudoku } from './Sudoku.jsx';
export { default as Checkers } from './Checkers.jsx';
export { default as ConnectFour } from './ConnectFour.jsx';
export { default as Hangman } from './Hangman.jsx';
export { default as WordSearch } from './WordSearch.jsx';
export { default as TypingTest } from './TypingTest.jsx';
export { default as PianoTiles } from './PianoTiles.jsx';
export { default as ColorSwitch } from './ColorSwitch.jsx';
export { default as BallBounce } from './BallBounce.jsx';
export { default as InfiniteShooter } from './InfiniteShooter.jsx';
export { default as BossRush } from './BossRush.jsx';

// New games (8 additional)
export { default as Solitaire } from './Solitaire.jsx';
export { default as Hearts } from './Hearts.jsx';
export { default as Jumpman } from './Jumpman.jsx';
export { default as FruitMerge } from './FruitMerge.jsx';
export { default as Chess } from './Chess.jsx';
export { default as CrashIt } from './CrashIt.jsx';
export { default as TapTapDash } from './TapTapDash.jsx';
export { default as KnifeHit } from './KnifeHit.jsx';
export { default as ZombieRush } from './ZombieRush.jsx';

// Game list configuration
export const games = [
  { name: 'Flappy Bird', component: 'FlappyBird' },
  { name: 'Snake', component: 'Snake' },
  { name: 'Brick Breaker', component: 'BrickBreaker' },
  { name: 'Space Invaders', component: 'SpaceInvaders' },
  { name: 'Endless Runner', component: 'EndlessRunner' },
  { name: 'Zombie Horde', component: 'ZombieHorde' },
  { name: 'Tower Defense', component: 'TowerDefense' },
  { name: 'Pac-Man', component: 'PacMan' },
  { name: 'Memory Match', component: 'MemoryMatch' },
  { name: 'Whack-a-Mole', component: 'WhackMole' },
  { name: 'Tap Counter', component: 'TapCounter' },
  { name: 'Balloon Pop', component: 'BalloonPop' },
  { name: 'Reaction Time', component: 'ReactionTime' },
  { name: 'Simon Says', component: 'SimonSays' },
  { name: 'Tic Tac Toe', component: 'TicTacToe' },
  { name: 'Math Rush', component: 'MathRush' },
  { name: 'Color Match', component: 'ColorMatch' },
  { name: 'Dodge Falling', component: 'DodgeFalling' },
  { name: 'Catch Fruit', component: 'CatchFruit' },
  { name: 'Target Shoot', component: 'TargetShoot' },
  { name: 'Pong', component: 'Pong' },
  { name: 'Stack Tower', component: 'StackTower' },
  { name: 'Quiz Game', component: 'Quiz' },
  { name: 'Number Sequence', component: 'NumberSeq' },
  { name: 'Slot Machine', component: 'Slots' },
  { name: 'Platform Jump', component: 'PlatformJump' },
  { name: 'Lights Out', component: 'LightsOut' },
  { name: 'Asteroid Dodge', component: 'AsteroidDodge' },
  { name: 'Word Scramble', component: 'WordScramble' },
  { name: 'Gravity Switch', component: 'GravitySwitch' },
  { name: 'Coin Collect', component: 'CoinCollect' },
  { name: 'Laser Defense', component: 'LaserDefense' },
  { name: 'Dirtbike', component: 'Dirtbike' },
  { name: 'Bubble Shooter', component: 'BubbleShooter' },
  { name: 'Tetris', component: 'Tetris' },
  { name: 'Minesweeper', component: 'Minesweeper' },
  { name: '2048', component: 'Game2048' },
  { name: 'Match 3', component: 'Match3' },
  { name: 'Crossword', component: 'Crossword' },
  { name: 'Sudoku', component: 'Sudoku' },
  { name: 'Checkers', component: 'Checkers' },
  { name: 'Connect Four', component: 'ConnectFour' },
  { name: 'Hangman', component: 'Hangman' },
  { name: 'Word Search', component: 'WordSearch' },
  { name: 'Piano Tiles', component: 'PianoTiles' },
  { name: 'Color Switch', component: 'ColorSwitch' },
  { name: 'Ball Bounce', component: 'BallBounce' },
  { name: 'Infinite Shooter', component: 'InfiniteShooter' },
  { name: 'Boss Rush', component: 'BossRush' },
  { name: 'Solitaire', component: 'Solitaire' },
  { name: 'Hearts', component: 'Hearts' },
  { name: 'Jumpman', component: 'Jumpman' },
  { name: 'Fruit Merge', component: 'FruitMerge' },
  { name: 'Chess', component: 'Chess' },
  { name: 'Crash It', component: 'CrashIt' },
  { name: 'Tap Tap Dash', component: 'TapTapDash' },
  { name: 'Knife Hit', component: 'KnifeHit' },
  { name: 'Zombie Rush', component: 'ZombieRush' },
];
