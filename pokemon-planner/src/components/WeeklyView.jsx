import React, { useState } from 'react';
import { getWeekStart, addDays, getTodayString, formatTime12, parseDateString } from '../utils.js';
import { getPokemon } from '../pokemon.js';
import PokemonBadge from './PokemonBadge.jsx';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8); // 8am to 8pm

export default function WeeklyView({ state, onDayClick }) {
  const today = getTodayString();
  const [weekStart, setWeekStart] = useState(getWeekStart(today));

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  function prevWeek() { setWeekStart((w) => addDays(w, -7)); }
  function nextWeek() { setWeekStart((w) => addDays(w, 7)); }

  const weekLabel = (() => {
    const start = parseDateString(weekStart);
    const end = parseDateString(addDays(weekStart, 6));
    const opts = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', { ...opts, year: 'numeric' })}`;
  })();

  return (
    <div>
      <div className="calendar-nav">
        <button className="icon-btn" onClick={prevWeek}>‹</button>
        <h2>{weekLabel}</h2>
        <button className="icon-btn" onClick={nextWeek}>›</button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="week-grid">
          <div className="week-header-cell time-col" />
          {days.map((d) => {
            const date = parseDateString(d);
            const isToday = d === today;
            return (
              <div
                key={d}
                className="week-header-cell"
                style={isToday ? { background: '#c23028' } : {}}
              >
                <div>{DAY_LABELS[date.getDay()]}</div>
                <div style={{ fontSize: '1rem', fontWeight: 900 }}>{date.getDate()}</div>
              </div>
            );
          })}

          {HOURS.map((hour) => (
            <React.Fragment key={hour}>
              <div className="week-time-label">
                {hour % 12 || 12}{hour < 12 ? 'a' : 'p'}
              </div>
              {days.map((d) => {
                const dayData = state.days[d];
                const tasks = dayData
                  ? dayData.tasks.filter((t) => {
                      if (t.isBreak) return false;
                      const [th] = t.startTime.split(':').map(Number);
                      return th === hour;
                    })
                  : [];

                return (
                  <div
                    key={d}
                    className={`week-cell${d === today ? ' today-col' : ''}${tasks.length > 0 ? ' has-task' : ''}`}
                    onClick={() => onDayClick(d)}
                    style={{ position: 'relative', minHeight: 32 }}
                  >
                    {tasks.map((t) => {
                      const poke = getPokemon(t.pokemonId);
                      return (
                        <div
                          key={t.id}
                          className="week-task-dot"
                          style={{ background: poke.color }}
                          title={t.name}
                        >
                          {t.name}
                          <span className="week-task-time">{formatTime12(t.startTime)}–{formatTime12(t.endTime)}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted" style={{ marginTop: 8, textAlign: 'center' }}>
        Click any cell to go to that day's schedule
      </p>
    </div>
  );
}
