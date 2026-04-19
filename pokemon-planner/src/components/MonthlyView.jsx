import React, { useState } from 'react';
import {
  getMonthStart, getDaysInMonth, addDays, getTodayString,
  parseDateString, getDateString, getDayOfWeek, formatTime12,
} from '../utils.js';
import { getPokemon, getPokemonSprite } from '../pokemon.js';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function MonthlyView({ state, onDayClick }) {
  const today = getTodayString();
  const [monthStart, setMonthStart] = useState(getMonthStart(today));

  const [year, month] = monthStart.split('-').map(Number);
  const daysInMonth = getDaysInMonth(monthStart);
  const firstDow = getDayOfWeek(monthStart);
  const monthLabel = parseDateString(monthStart).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  function prevMonth() {
    const d = parseDateString(monthStart);
    d.setMonth(d.getMonth() - 1);
    setMonthStart(getDateString(new Date(d.getFullYear(), d.getMonth(), 1)));
  }
  function nextMonth() {
    const d = parseDateString(monthStart);
    d.setMonth(d.getMonth() + 1);
    setMonthStart(getDateString(new Date(d.getFullYear(), d.getMonth(), 1)));
  }

  const cells = [];
  for (let i = 0; i < firstDow; i++) {
    cells.push({ dateStr: addDays(monthStart, i - firstDow), otherMonth: true });
  }
  for (let d = 0; d < daysInMonth; d++) {
    cells.push({ dateStr: addDays(monthStart, d), otherMonth: false });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ dateStr: addDays(monthStart, daysInMonth - 1 + cells.length - daysInMonth - firstDow + 1), otherMonth: true });
  }

  return (
    <div>
      <div className="calendar-nav">
        <button className="icon-btn" onClick={prevMonth}>‹</button>
        <h2>{monthLabel}</h2>
        <button className="icon-btn" onClick={nextMonth}>›</button>
      </div>

      <div className="month-grid" style={{ marginBottom: 4 }}>
        {DAY_NAMES.map((d) => (
          <div key={d} className="month-day-header">{d}</div>
        ))}
      </div>

      <div className="month-grid">
        {cells.map(({ dateStr, otherMonth }, i) => {
          const dayData = state.days[dateStr];
          const isToday = dateStr === today;
          const tasks = dayData ? dayData.tasks.filter((t) => !t.isBreak) : [];
          const date = parseDateString(dateStr);

          return (
            <div
              key={i}
              className={`month-cell${isToday ? ' today' : ''}${otherMonth ? ' other-month' : ''}`}
              onClick={() => !otherMonth && onDayClick(dateStr)}
            >
              <div className="month-date">{date.getDate()}</div>
              {tasks.length > 0 && (
                <div className="month-pokemon-dots">
                  {tasks.slice(0, 5).map((t) => {
                    const poke = getPokemon(t.pokemonId);
                    return (
                      <div
                        key={t.id}
                        className="month-pokemon-dot"
                        style={{ background: poke.bg, border: `1px solid ${poke.color}` }}
                        title={`${t.name} (${formatTime12(t.startTime)}–${formatTime12(t.endTime)})`}
                      >
                        <img
                          src={getPokemonSprite(poke.id)}
                          alt={poke.name}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      </div>
                    );
                  })}
                  {tasks.length > 5 && (
                    <div style={{ fontSize: '0.58rem', color: 'var(--text-light)', fontWeight: 700 }}>
                      +{tasks.length - 5}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-sm text-muted" style={{ marginTop: 10, textAlign: 'center' }}>
        Click a day to view its schedule
      </p>
    </div>
  );
}
