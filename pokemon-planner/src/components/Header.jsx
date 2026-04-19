import React from 'react';

const VIEWS = [
  { id: 'today', label: '📅 Today' },
  { id: 'week', label: '📆 Week' },
  { id: 'month', label: '🗓️ Month' },
  { id: 'tasks', label: '⚙️ My Tasks' },
];

export default function Header({ view, setView, stars, onParentClick }) {
  return (
    <header className="app-header">
      <div className="header-top">
        <div className="header-title">
          <span>⚡</span> Pokémon Planner
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="star-badge" onClick={onParentClick} title="Parent Mode">
            <span className="star-icon">⭐</span>
            <span>{Number.isInteger(stars) ? stars : stars.toFixed(1)}</span>
          </button>
        </div>
      </div>
      <nav className="header-nav">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            className={`nav-btn${view === v.id ? ' active' : ''}`}
            onClick={() => setView(v.id)}
          >
            {v.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
