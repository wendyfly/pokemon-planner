import React, { useState } from 'react';
import { POKEMON_LIST, getPokemonSprite } from '../pokemon.js';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DEFAULT_FORM = {
  name: '',
  estimatedMinutes: 15,
  pokemonId: 25,
  recurrence: { type: 'daily', days: [] },
};

export default function AddTaskModal({ initial, onSave, onClose, hideRecurrence = false }) {
  const [form, setForm] = useState(initial || DEFAULT_FORM);
  const [imgFailed, setImgFailed] = useState({});

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleDay(d) {
    const days = form.recurrence.days.includes(d)
      ? form.recurrence.days.filter((x) => x !== d)
      : [...form.recurrence.days, d];
    setForm((f) => ({ ...f, recurrence: { ...f.recurrence, days } }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    const mins = Number(form.estimatedMinutes);
    onSave({ ...form, estimatedMinutes: mins > 0 ? mins : 15 });
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">
          {initial ? '✏️ Edit Task' : '➕ Add New Task'}
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Task Name</label>
            <input
              className="form-input"
              placeholder="e.g. Homework, Reading..."
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Estimated Time (minutes)</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="180"
              value={form.estimatedMinutes}
              onChange={(e) => set('estimatedMinutes', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Choose Pokémon</label>
            <div className="pokemon-grid">
              {POKEMON_LIST.map((p) => (
                <div
                  key={p.id}
                  className={`pokemon-pick-item${form.pokemonId === p.id ? ' selected' : ''}`}
                  style={{ borderColor: form.pokemonId === p.id ? p.color : undefined, background: form.pokemonId === p.id ? p.bg : undefined }}
                  onClick={() => set('pokemonId', p.id)}
                >
                  {!imgFailed[p.id] ? (
                    <img
                      src={getPokemonSprite(p.id)}
                      alt={p.name}
                      onError={() => setImgFailed((f) => ({ ...f, [p.id]: true }))}
                    />
                  ) : (
                    <div style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.55rem', fontWeight: 700, color: p.color }}>
                      {p.name}
                    </div>
                  )}
                  <span style={{ color: form.pokemonId === p.id ? p.color : undefined }}>{p.name}</span>
                </div>
              ))}
            </div>
          </div>

          {!hideRecurrence && <div className="form-group">
            <label className="form-label">Repeat</label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              {['none', 'daily', 'weekly'].map((type) => (
                <button
                  type="button"
                  key={type}
                  className={`day-pill${form.recurrence.type === type ? ' selected' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, recurrence: { ...f.recurrence, type } }))}
                >
                  {type === 'none' ? 'One-time' : type === 'daily' ? 'Every Day' : 'Specific Days'}
                </button>
              ))}
            </div>
            {form.recurrence.type === 'weekly' && (
              <div className="day-pills">
                {DAY_NAMES.map((name, idx) => (
                  <button
                    type="button"
                    key={idx}
                    className={`day-pill${form.recurrence.days.includes(idx) ? ' selected' : ''}`}
                    onClick={() => toggleDay(idx)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">
              {initial ? '💾 Save' : '➕ Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
