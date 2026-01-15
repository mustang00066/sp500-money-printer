import React, { useState, useRef, useCallback } from 'react';
import { sounds } from '../audio';

const ReactionTime = ({ isActive }) => {
  const [state, setState] = useState('idle');
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  const [best, setBest] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const timeoutRef = useRef(null);

  const resetGame = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setState('idle');
    setTime(0);
    setAttempts([]);
    sounds.start();
  }, []);

  const go = () => {
    setState('ready');
    sounds.tap();
    timeoutRef.current = setTimeout(() => {
      setState('go');
      setStart(Date.now());
      sounds.powerUp();
    }, Math.random() * 3000 + 2000);
  };

  const tap = () => {
    if (state === 'idle') {
      go();
    } else if (state === 'ready') {
      // Too early!
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setState('early');
      sounds.wrong();
    } else if (state === 'go') {
      const t = Date.now() - start;
      setTime(t);
      setAttempts(prev => [...prev, t]);
      if (!best || t < best) setBest(t);
      setState('done');
      sounds.collect();
    } else if (state === 'done' || state === 'early') {
      go();
    }
  };

  const getAverage = () => {
    if (attempts.length === 0) return 0;
    return Math.round(attempts.reduce((a, b) => a + b, 0) / attempts.length);
  };

  const getRating = (ms) => {
    if (ms < 200) return { text: 'SUPERHUMAN!', color: '#facc15' };
    if (ms < 250) return { text: 'EXCELLENT', color: '#22c55e' };
    if (ms < 300) return { text: 'GOOD', color: '#3b82f6' };
    if (ms < 400) return { text: 'AVERAGE', color: '#f97316' };
    return { text: 'SLOW', color: '#ef4444' };
  };

  const backgrounds = {
    idle: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
    ready: 'linear-gradient(180deg, #7f1d1d 0%, #dc2626 50%, #ef4444 100%)',
    go: 'linear-gradient(180deg, #14532d 0%, #22c55e 50%, #4ade80 100%)',
    done: 'linear-gradient(180deg, #4c1d95 0%, #7c3aed 50%, #a78bfa 100%)',
    early: 'linear-gradient(180deg, #7c2d12 0%, #f97316 50%, #fb923c 100%)'
  };

  return (
    <div
      onClick={tap}
      className="game-container"
      style={{
        background: backgrounds[state],
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        transition: 'background 0.3s'
      }}
    >
      {state === 'idle' && (
        <>
          <div style={{
            fontSize: 28,
            color: 'white',
            fontWeight: 'bold',
            marginBottom: 24,
            textShadow: '0 0 20px rgba(148,163,184,0.5)',
          }}>
            REACTION TEST
          </div>
          <div style={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            background: 'linear-gradient(180deg, #475569 0%, #334155 50%, #1e293b 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 24,
            boxShadow: '0 8px 24px rgba(0,0,0,0.4), inset 0 4px 8px rgba(255,255,255,0.1)',
          }}>
            <div style={{
              width: 50,
              height: 50,
              background: 'radial-gradient(circle at 35% 35%, #86efac 0%, #22c55e 50%, #15803d 100%)',
              borderRadius: '50%',
              boxShadow: '0 0 20px rgba(34,197,94,0.6), inset -2px -2px 4px rgba(0,0,0,0.2)',
            }} />
          </div>
          <div style={{
            fontSize: 14,
            color: '#22c55e',
            padding: '14px 28px',
            border: '2px solid #22c55e',
            borderRadius: 8,
            boxShadow: '0 0 20px rgba(34,197,94,0.3)',
          }}>
            TAP TO START
          </div>
          {best && (
            <div style={{ fontSize: 14, color: '#facc15', marginTop: 16 }}>
              BEST: {best}ms
            </div>
          )}
        </>
      )}

      {state === 'ready' && (
        <>
          <div style={{
            fontSize: 28,
            color: 'white',
            fontWeight: 'bold',
            marginBottom: 24,
            textShadow: '0 0 20px rgba(254,202,202,0.5)',
          }}>
            WAIT FOR GREEN...
          </div>
          <div style={{
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 40% 40%, #fca5a5 0%, #ef4444 40%, #b91c1c 100%)',
            animation: 'pulse 1s infinite',
            boxShadow: '0 0 40px rgba(239,68,68,0.6), inset -4px -4px 8px rgba(0,0,0,0.3), inset 4px 4px 8px rgba(255,255,255,0.2)',
          }} />
          <style>{`
            @keyframes pulse {
              0%, 100% { transform: scale(1); box-shadow: 0 0 40px rgba(239,68,68,0.6), inset -4px -4px 8px rgba(0,0,0,0.3), inset 4px 4px 8px rgba(255,255,255,0.2); }
              50% { transform: scale(1.08); box-shadow: 0 0 60px rgba(239,68,68,0.8), inset -4px -4px 8px rgba(0,0,0,0.3), inset 4px 4px 8px rgba(255,255,255,0.2); }
            }
          `}</style>
        </>
      )}

      {state === 'go' && (
        <>
          <div style={{
            fontSize: 44,
            color: 'white',
            fontWeight: 'bold',
            textShadow: '0 0 30px rgba(134,239,172,0.8)',
            marginBottom: 24,
          }}>
            TAP NOW!
          </div>
          <div style={{
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 40% 40%, #bbf7d0 0%, #22c55e 40%, #15803d 100%)',
            boxShadow: '0 0 50px rgba(34,197,94,0.8), inset -4px -4px 8px rgba(0,0,0,0.2), inset 4px 4px 8px rgba(255,255,255,0.3)',
          }} />
        </>
      )}

      {state === 'early' && (
        <>
          <div style={{
            fontSize: 32,
            color: 'white',
            fontWeight: 'bold',
            marginBottom: 12,
            textShadow: '0 0 20px rgba(251,191,36,0.5)',
          }}>
            TOO EARLY!
          </div>
          <div style={{ fontSize: 16, color: 'rgba(255,255,255,0.8)', marginBottom: 24 }}>
            Wait for green
          </div>
          <div style={{
            fontSize: 14,
            color: 'white',
            padding: '12px 24px',
            border: '2px solid rgba(255,255,255,0.8)',
            borderRadius: 8,
          }}>
            TAP TO TRY AGAIN
          </div>
        </>
      )}

      {state === 'done' && (
        <>
          <div style={{
            fontSize: 64,
            color: 'white',
            fontWeight: 'bold',
            marginBottom: 12,
            textShadow: '0 4px 8px rgba(0,0,0,0.3)',
          }}>
            {time}ms
          </div>
          <div style={{
            fontSize: 22,
            color: getRating(time).color,
            fontWeight: 'bold',
            marginBottom: 20,
            textShadow: `0 0 15px ${getRating(time).color}`,
          }}>
            {getRating(time).text}
          </div>
          <div style={{
            background: 'rgba(0,0,0,0.3)',
            padding: '12px 20px',
            borderRadius: 12,
            marginBottom: 12,
          }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
              Attempts: {attempts.length} | Avg: {getAverage()}ms
            </div>
          </div>
          {best && (
            <div style={{
              fontSize: 16,
              color: '#facc15',
              textShadow: '0 0 10px rgba(250,204,21,0.5)',
            }}>
              Best: {best}ms
            </div>
          )}
          <div style={{
            fontSize: 14,
            marginTop: 20,
            color: 'rgba(255,255,255,0.7)',
            padding: '12px 24px',
            border: '2px solid rgba(255,255,255,0.4)',
            borderRadius: 8,
          }}>
            TAP TO GO AGAIN
          </div>
        </>
      )}
    </div>
  );
};

export default ReactionTime;
