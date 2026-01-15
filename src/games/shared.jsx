import React, { Component } from 'react';

// Error boundary to catch game crashes
export class GameErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ background: '#300', color: '#F88', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', padding: 20 }}>
          <div style={{ fontSize: 16, marginBottom: 10 }}>Game Error</div>
          <div style={{ fontSize: 10 }}>{this.state.error?.message}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Pixel art helper component
export const PixelSprite = ({ pixels, size = 4, style = {} }) => (
  <div style={{ position: 'relative', ...style }}>
    {pixels.map((row, y) => row.split('').map((c, x) => c !== '.' && (
      <div key={`${x}-${y}`} style={{ position: 'absolute', left: x * size, top: y * size, width: size, height: size, background: c === '1' ? '#FFD700' : c === '2' ? '#FF8C00' : c === '3' ? '#FFF' : c === '4' ? '#000' : c === '5' ? '#E44' : c === '6' ? '#4A4' : c === '7' ? '#44F' : c === '8' ? '#888' : c === '9' ? '#A52' : c === 'A' ? '#F88' : c === 'B' ? '#8F8' : c === 'C' ? '#88F' : c }} />
    )))}
  </div>
);
