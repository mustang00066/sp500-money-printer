import React, { useState, useEffect, useCallback } from 'react';
import { sounds } from '../audio';

const TargetShoot = ({ isActive }) => {
  const [targets, setTargets] = useState([]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(20);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lastHit, setLastHit] = useState(null);

  const resetGame = useCallback(() => {
    setTargets([]);
    setScore(0);
    setTime(20);
    setCombo(0);
    setLastHit(null);
    setStarted(true);
    sounds.start();
  }, []);

  useEffect(() => {
    if (!isActive || !started || time <= 0) return;

    const spawn = setInterval(() => {
      setTargets(t => [...t, {
        id: Date.now() + Math.random(),
        x: Math.random() * 260 + 45,
        y: Math.random() * 340 + 70,
        size: Math.random() * 25 + 25,
        life: 2000
      }]);
    }, 500);

    const timer = setInterval(() => {
      setTime(t => {
        if (t <= 1) {
          setBest(b => Math.max(b, score));
          sounds.gameOver();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const update = setInterval(() => {
      setTargets(t => t.map(target => ({
        ...target,
        life: target.life - 50
      })).filter(target => target.life > 0));
    }, 50);

    return () => {
      clearInterval(spawn);
      clearInterval(timer);
      clearInterval(update);
    };
  }, [isActive, started, time, score]);

  const shoot = (e, id, size) => {
    e.stopPropagation();
    if (time <= 0) return;

    setTargets(t => t.filter(x => x.id !== id));
    const points = Math.round(80 / size) + (combo >= 3 ? 5 : 0);
    setScore(s => s + points);
    setCombo(c => c + 1);
    setLastHit({ points, x: e.clientX, y: e.clientY });
    setTimeout(() => setLastHit(null), 300);
    sounds.hit();
  };

  const handleContainerClick = () => {
    if (!started || time <= 0) {
      resetGame();
    } else {
      // Missed shot
      setCombo(0);
    }
  };

  return (
    <div
      onClick={handleContainerClick}
      className="game-container"
      style={{
        background: 'linear-gradient(180deg, #78350f 0%, #92400e 50%, #451a03 100%)',
        cursor: started && time > 0 ? 'crosshair' : 'pointer'
      }}
    >
      {/* Background wood texture */}
      {[...Array(6)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${i * 80}px`,
          height: 2,
          background: 'rgba(0,0,0,0.15)',
        }} />
      ))}

      {!started && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#f97316',
              marginBottom: 24,
              textShadow: '0 0 20px rgba(249,115,22,0.5)',
              fontWeight: 'bold',
            }}>
              TARGET SHOOT
            </div>
            <div style={{
              width: 70,
              height: 70,
              borderRadius: '50%',
              background: 'radial-gradient(circle, #fef2f2 0%, #fecaca 30%, #dc2626 50%, #b91c1c 70%, #7f1d1d 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
              boxShadow: '0 0 20px rgba(220,38,38,0.5), inset 0 2px 4px rgba(255,255,255,0.3)',
            }}>
              <div style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: '#dc2626',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3)',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 20 }}>
              TAP TARGETS TO SHOOT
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
            {best > 0 && (
              <div style={{ fontSize: 14, color: '#facc15', marginTop: 16 }}>
                BEST: {best}
              </div>
            )}
          </div>
        </div>
      )}

      {started && time > 0 && (
        <>
          {/* UI */}
          <div style={{
            position: 'absolute',
            top: 16,
            left: 16,
            color: '#fef08a',
            fontWeight: 'bold',
            fontSize: 18,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.5), rgba(0,0,0,0.7))',
            padding: '8px 16px',
            borderRadius: 10,
          }}>
            {score}
          </div>
          <div style={{
            position: 'absolute',
            top: 16,
            right: 16,
            color: time <= 5 ? '#fca5a5' : 'white',
            fontWeight: 'bold',
            fontSize: 18,
            background: time <= 5
              ? 'linear-gradient(180deg, rgba(185,28,28,0.5), rgba(127,29,29,0.7))'
              : 'linear-gradient(180deg, rgba(0,0,0,0.5), rgba(0,0,0,0.7))',
            padding: '8px 16px',
            borderRadius: 10,
            boxShadow: time <= 5 ? '0 0 15px rgba(239,68,68,0.4)' : 'none',
          }}>
            {time}s
          </div>

          {/* Combo indicator */}
          {combo >= 3 && (
            <div style={{
              position: 'absolute',
              top: 56,
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#facc15',
              fontSize: 16,
              fontWeight: 'bold',
              textShadow: '0 0 10px rgba(250,204,21,0.5)',
            }}>
              {combo}x COMBO!
            </div>
          )}

          {/* Targets */}
          {targets.map(t => (
            <div
              key={t.id}
              onClick={(e) => shoot(e, t.id, t.size)}
              style={{
                position: 'absolute',
                left: t.x - t.size / 2,
                top: t.y - t.size / 2,
                width: t.size,
                height: t.size,
                borderRadius: '50%',
                cursor: 'crosshair',
                background: `radial-gradient(circle,
                  rgba(254,242,242,${t.life / 2000}) 0%,
                  rgba(254,202,202,${t.life / 2000}) 20%,
                  rgba(220,38,38,${t.life / 2000}) 40%,
                  rgba(185,28,28,${t.life / 2000}) 60%,
                  rgba(127,29,29,${t.life / 2000 * 0.8}) 100%)`,
                boxShadow: `0 0 ${t.size / 3}px rgba(220,38,38,${t.life / 2000 * 0.6})`,
                transition: 'opacity 0.1s'
              }}
            >
              {/* White ring */}
              <div style={{
                position: 'absolute',
                inset: t.size * 0.18,
                borderRadius: '50%',
                border: `${t.size * 0.04}px solid rgba(255,255,255,${t.life / 2000 * 0.8})`,
              }} />
              {/* Center bullseye */}
              <div style={{
                position: 'absolute',
                inset: t.size * 0.38,
                borderRadius: '50%',
                background: `radial-gradient(circle, rgba(220,38,38,${t.life / 2000}) 0%, rgba(127,29,29,${t.life / 2000}) 100%)`,
                boxShadow: `inset 0 2px 4px rgba(0,0,0,0.3)`,
              }} />
            </div>
          ))}

          {/* Hit feedback */}
          {lastHit && (
            <div style={{
              position: 'fixed',
              left: lastHit.x,
              top: lastHit.y - 30,
              color: '#facc15',
              fontSize: 24,
              fontWeight: 'bold',
              pointerEvents: 'none',
              textShadow: '0 0 10px rgba(250,204,21,0.8)',
              animation: 'fadeUp 0.3s forwards'
            }}>
              +{lastHit.points}
            </div>
          )}
          <style>{`
            @keyframes fadeUp {
              to { transform: translateY(-20px); opacity: 0; }
            }
          `}</style>
        </>
      )}

      {started && time <= 0 && (
        <div className="overlay" style={{ background: 'rgba(0,0,0,0.9)' }}>
          <div className="overlay-content">
            <div style={{
              fontSize: 28,
              color: '#f97316',
              marginBottom: 12,
              textShadow: '0 0 20px rgba(249,115,22,0.5)',
              fontWeight: 'bold',
            }}>
              TIME'S UP!
            </div>
            <div style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 12, color: '#fff' }}>
              {score}
            </div>
            {score > best && score > 0 && (
              <div style={{
                color: '#facc15',
                fontSize: 18,
                marginBottom: 12,
                textShadow: '0 0 15px rgba(250,204,21,0.5)',
              }}>
                NEW BEST!
              </div>
            )}
            <div style={{
              fontSize: 14,
              marginTop: 16,
              color: '#60a5fa',
              padding: '12px 24px',
              border: '2px solid #60a5fa',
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

export default TargetShoot;
