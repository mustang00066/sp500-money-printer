import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const Snake = ({ isActive }) => {
  const [snake, setSnake] = useState([{ x: 10, y: 10 }]);
  const [food, setFood] = useState({ x: 15, y: 15 });
  const [dir, setDir] = useState('right');
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);
  const dirRef = useRef('right');
  const CELL = 15;
  const GRID = 20;

  useEffect(() => { dirRef.current = dir; }, [dir]);

  const resetGame = useCallback(() => {
    setSnake([{ x: 10, y: 10 }]);
    setFood({ x: Math.floor(Math.random() * 18) + 1, y: Math.floor(Math.random() * 18) + 1 });
    setDir('right');
    dirRef.current = 'right';
    setScore(0);
    setDead(false);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || dead || !started) return;
    const loop = setInterval(() => {
      setSnake(s => {
        const head = { ...s[0] };
        if (dirRef.current === 'up') head.y--;
        else if (dirRef.current === 'down') head.y++;
        else if (dirRef.current === 'left') head.x--;
        else head.x++;

        if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID ||
            s.some(seg => seg.x === head.x && seg.y === head.y)) {
          setDead(true);
          sounds.gameOver();
          return s;
        }

        const ns = [head, ...s];
        if (head.x === food.x && head.y === food.y) {
          setScore(sc => sc + 10);
          setFood({ x: Math.floor(Math.random() * 18) + 1, y: Math.floor(Math.random() * 18) + 1 });
          sounds.collect();
        } else {
          ns.pop();
        }
        return ns;
      });
    }, 120);
    return () => clearInterval(loop);
  }, [isActive, dead, started, food]);

  const tap = (e) => {
    if (dead || !started) {
      resetGame();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    const currentDir = dirRef.current;

    let newDir = currentDir;
    if (Math.abs(dx) > Math.abs(dy)) {
      newDir = dx > 0 ? 'right' : 'left';
    } else {
      newDir = dy > 0 ? 'down' : 'up';
    }

    const opposites = { up: 'down', down: 'up', left: 'right', right: 'left' };
    if (newDir !== opposites[currentDir]) {
      setDir(newDir);
      sounds.move();
    }
  };

  // Get direction from one segment to the next
  const getSegmentDirection = (curr, prev, next) => {
    if (!prev) return dirRef.current;
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    if (dx > 0) return 'right';
    if (dx < 0) return 'left';
    if (dy > 0) return 'down';
    return 'up';
  };

  // Render snake segment with rounded style
  const renderSegment = (seg, index, arr) => {
    const isHead = index === 0;
    const isTail = index === arr.length - 1;
    const prevSeg = arr[index - 1];
    const nextSeg = arr[index + 1];

    // Calculate segment connection corners
    const getCorners = () => {
      if (arr.length === 1) return '50%';
      if (isHead) {
        const dir = dirRef.current;
        if (dir === 'up') return '50% 50% 30% 30%';
        if (dir === 'down') return '30% 30% 50% 50%';
        if (dir === 'left') return '50% 30% 30% 50%';
        return '30% 50% 50% 30%';
      }
      if (isTail) {
        if (!prevSeg) return '30%';
        const dx = seg.x - prevSeg.x;
        const dy = seg.y - prevSeg.y;
        if (dy > 0) return '30% 30% 50% 50%';
        if (dy < 0) return '50% 50% 30% 30%';
        if (dx > 0) return '30% 50% 50% 30%';
        return '50% 30% 30% 50%';
      }
      return '30%';
    };

    // Snake gradient colors
    const bodyGradient = isHead
      ? 'linear-gradient(135deg, #16a34a 0%, #15803d 50%, #166534 100%)'
      : `linear-gradient(135deg, #22c55e ${index * 2}%, #16a34a ${50 + index}%, #15803d 100%)`;

    // Scale pattern (every other segment slightly different)
    const patternOpacity = index % 2 === 0 ? 0.15 : 0;

    return (
      <div key={index} style={{
        position: 'absolute',
        left: seg.x * CELL,
        top: seg.y * CELL,
        width: CELL - 1,
        height: CELL - 1,
        background: bodyGradient,
        borderRadius: getCorners(),
        boxShadow: isHead
          ? '0 2px 8px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.3)'
          : '0 1px 3px rgba(0,0,0,0.3)',
        transition: 'left 0.08s, top 0.08s',
        zIndex: arr.length - index,
      }}>
        {/* Scale pattern overlay */}
        {patternOpacity > 0 && (
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(45deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
            borderRadius: 'inherit',
          }} />
        )}

        {/* Eyes for head */}
        {isHead && (
          <>
            <div style={{
              position: 'absolute',
              width: 4,
              height: 4,
              background: 'white',
              borderRadius: '50%',
              top: dirRef.current === 'down' ? 8 : dirRef.current === 'up' ? 2 : 4,
              left: dirRef.current === 'right' ? 9 : dirRef.current === 'left' ? 2 : 2,
              boxShadow: 'inset 1px 1px 1px rgba(0,0,0,0.5)',
            }}>
              <div style={{
                position: 'absolute',
                width: 2,
                height: 2,
                background: '#000',
                borderRadius: '50%',
                top: 1,
                left: 1,
              }} />
            </div>
            <div style={{
              position: 'absolute',
              width: 4,
              height: 4,
              background: 'white',
              borderRadius: '50%',
              top: dirRef.current === 'down' ? 8 : dirRef.current === 'up' ? 2 : 4,
              right: dirRef.current === 'left' ? 9 : dirRef.current === 'right' ? 2 : 2,
              boxShadow: 'inset 1px 1px 1px rgba(0,0,0,0.5)',
            }}>
              <div style={{
                position: 'absolute',
                width: 2,
                height: 2,
                background: '#000',
                borderRadius: '50%',
                top: 1,
                left: 1,
              }} />
            </div>

            {/* Tongue */}
            <div style={{
              position: 'absolute',
              width: 2,
              height: 6,
              background: '#ef4444',
              borderRadius: '0 0 2px 2px',
              ...(dirRef.current === 'right' && { right: -5, top: 6, width: 6, height: 2, borderRadius: '0 2px 2px 0' }),
              ...(dirRef.current === 'left' && { left: -5, top: 6, width: 6, height: 2, borderRadius: '2px 0 0 2px' }),
              ...(dirRef.current === 'up' && { top: -5, left: 6 }),
              ...(dirRef.current === 'down' && { bottom: -5, left: 6, borderRadius: '2px 2px 0 0' }),
            }}>
              {/* Forked tongue tip */}
              <div style={{
                position: 'absolute',
                ...(dirRef.current === 'right' && { right: -3, top: -2, width: 0, height: 0, borderLeft: '4px solid #ef4444', borderTop: '2px solid transparent', borderBottom: '2px solid transparent' }),
                ...(dirRef.current === 'left' && { left: -3, top: -2, width: 0, height: 0, borderRight: '4px solid #ef4444', borderTop: '2px solid transparent', borderBottom: '2px solid transparent' }),
                ...(dirRef.current === 'up' && { top: -3, left: -2, width: 0, height: 0, borderBottom: '4px solid #ef4444', borderLeft: '2px solid transparent', borderRight: '2px solid transparent' }),
                ...(dirRef.current === 'down' && { bottom: -3, left: -2, width: 0, height: 0, borderTop: '4px solid #ef4444', borderLeft: '2px solid transparent', borderRight: '2px solid transparent' }),
              }} />
            </div>
          </>
        )}
      </div>
    );
  };

  // Render apple food
  const renderFood = () => (
    <div style={{
      position: 'absolute',
      left: food.x * CELL - 1,
      top: food.y * CELL - 2,
      width: CELL + 2,
      height: CELL + 4,
    }}>
      {/* Apple body */}
      <div style={{
        width: CELL,
        height: CELL,
        background: 'radial-gradient(ellipse at 30% 30%, #ef4444 0%, #dc2626 40%, #b91c1c 100%)',
        borderRadius: '45% 45% 50% 50%',
        boxShadow: '0 2px 6px rgba(0,0,0,0.3), inset -2px -2px 4px rgba(0,0,0,0.2), inset 2px 2px 4px rgba(255,255,255,0.3)',
        position: 'relative',
      }}>
        {/* Shine */}
        <div style={{
          position: 'absolute',
          top: 2,
          left: 3,
          width: 4,
          height: 5,
          background: 'rgba(255,255,255,0.5)',
          borderRadius: '50%',
        }} />
      </div>
      {/* Stem */}
      <div style={{
        position: 'absolute',
        top: -3,
        left: '50%',
        transform: 'translateX(-50%) rotate(15deg)',
        width: 2,
        height: 5,
        background: 'linear-gradient(90deg, #78350f, #92400e)',
        borderRadius: '1px',
      }} />
      {/* Leaf */}
      <div style={{
        position: 'absolute',
        top: -2,
        left: '55%',
        width: 6,
        height: 4,
        background: 'linear-gradient(135deg, #22c55e, #16a34a)',
        borderRadius: '0 80% 0 80%',
        transform: 'rotate(30deg)',
      }} />
    </div>
  );

  return (
    <div onClick={tap} className="game-container" style={{
      background: 'linear-gradient(180deg, #064e3b 0%, #065f46 50%, #047857 100%)',
    }}>
      {/* HUD */}
      <div style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.6)',
        padding: '8px 20px',
        borderRadius: 20,
        border: '2px solid #22c55e',
        boxShadow: '0 0 15px rgba(34,197,94,0.3)',
      }}>
        <span style={{ color: '#4ade80', fontSize: 14, fontWeight: 'bold' }}>
          SCORE: {score}
        </span>
      </div>

      {/* Game board */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: GRID * CELL,
        height: GRID * CELL,
        background: 'linear-gradient(135deg, #166534 0%, #14532d 100%)',
        border: '4px solid #22c55e',
        borderRadius: 8,
        boxShadow: '0 0 30px rgba(34,197,94,0.4), inset 0 0 60px rgba(0,0,0,0.3)',
        overflow: 'hidden',
      }}>
        {/* Grid pattern */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
          `,
          backgroundSize: `${CELL}px ${CELL}px`,
        }} />

        {/* Food */}
        {renderFood()}

        {/* Snake */}
        {snake.map((seg, i, arr) => renderSegment(seg, i, arr))}
      </div>

      {/* Direction hint */}
      <div style={{
        position: 'absolute',
        bottom: 80,
        left: '50%',
        transform: 'translateX(-50%)',
        color: '#4ade80',
        fontSize: 10,
        opacity: 0.6,
        textAlign: 'center',
      }}>
        TAP TO TURN
      </div>

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#4ade80',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(74,222,128,0.5)',
            }}>
              SNAKE
            </div>

            {/* Snake preview */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 24, justifyContent: 'center' }}>
              {[0, 1, 2, 3, 4].map(i => (
                <div key={i} style={{
                  width: 20,
                  height: 20,
                  background: i === 0
                    ? 'linear-gradient(135deg, #16a34a, #15803d)'
                    : 'linear-gradient(135deg, #22c55e, #16a34a)',
                  borderRadius: i === 0 ? '50% 30% 30% 50%' : i === 4 ? '30% 50% 50% 30%' : '30%',
                  boxShadow: i === 0 ? '0 2px 6px rgba(0,0,0,0.4)' : '0 1px 3px rgba(0,0,0,0.3)',
                }} />
              ))}
            </div>

            <div style={{ fontSize: 11, color: '#888', marginBottom: 20 }}>
              EAT THE APPLES!
            </div>

            <div style={{
              fontSize: 14,
              color: '#4ade80',
              padding: '12px 24px',
              border: '2px solid #4ade80',
              borderRadius: 8,
            }}>
              TAP TO START
            </div>
          </div>
        </div>
      )}

      {dead && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div className="overlay-content">
            <div style={{ fontSize: 28, color: '#ef4444', marginBottom: 16 }}>
              GAME OVER
            </div>
            <div style={{ fontSize: 20, color: '#fbbf24', marginBottom: 8 }}>
              SCORE: {score}
            </div>
            <div style={{
              fontSize: 12,
              marginTop: 20,
              color: '#4ade80',
              padding: '10px 20px',
              border: '2px solid #4ade80',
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

export default Snake;
