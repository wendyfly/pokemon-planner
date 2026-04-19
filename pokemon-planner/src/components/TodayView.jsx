import React, { useState, useRef } from 'react';
import PokemonBadge from './PokemonBadge.jsx';
import AddTaskModal from './AddTaskModal.jsx';
import { formatDateLong, formatTime12, getTodayString, timeToMinutes, minutesToTime, nanoid, msToMinutesSinceMidnight } from '../utils.js';

function msToHHMM(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
import { autoSchedule, resequenceWithBreaks, totalTaskMinutes, DEFAULT_BREAK_MINUTES } from '../scheduler.js';
import { getPokemon } from '../pokemon.js';

const PX_PER_MIN = 2.4;

export default function TodayView({ store }) {
  const today = getTodayString();
  const { state, initDay, lockDay, startTask, completeTask, resetTaskStatus,
          autoScheduleDay, updateBreakMinutes, updateScheduledTask, resetDay, reorderDayTasks,
          addOneOffTask, removeTaskFromDay, updateDaySettings, getApplicableTemplates } = store;

  const day = state.days[today];
  const [showAddModal, setShowAddModal] = useState(false);
  const [setupForm, setSetupForm] = useState({ startTime: '15:00', bedtime: '20:30', breakMinutes: DEFAULT_BREAK_MINUTES });
  const [selectedTemplates, setSelectedTemplates] = useState(null);
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [celebrateId, setCelebrateId] = useState(null);
  const [editingTimes, setEditingTimes] = useState(false);
  const [breakPopover, setBreakPopover] = useState(null); // { x, y, taskId, value }
  const [editingTask, setEditingTask] = useState(null); // scheduled task object

  function handleBreakClick(e, task) {
    if (day?.locked) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setBreakPopover({
      x: rect.left,
      y: rect.bottom + 6,
      taskId: task.id,
      value: String(task.estimatedMinutes),
    });
  }

  function handleBreakSave(e) {
    e.preventDefault();
    const mins = parseInt(breakPopover.value, 10);
    if (!isNaN(mins) && mins >= 0) {
      updateScheduledTask(today, breakPopover.taskId, { estimatedMinutes: mins });
    }
    setBreakPopover(null);
  }
  const [timesForm, setTimesForm] = useState({ startTime: '', bedtime: '' });

  const applicableTemplates = getApplicableTemplates(today, state.taskTemplates);

  function getDefaultSelected() {
    return new Set(applicableTemplates.map((t) => t.id));
  }

  const selected = selectedTemplates ?? getDefaultSelected();

  function toggleTemplate(id) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedTemplates(next);
  }

  function handleSetupSubmit(e) {
    e.preventDefault();
    const extraIds = [...selected];
    initDay(today, setupForm.startTime, setupForm.bedtime, extraIds, Number(setupForm.breakMinutes) || DEFAULT_BREAK_MINUTES);
  }

  function handleConfirmDay() {
    lockDay(today);
  }

  function handleEditTimes() {
    setTimesForm({
      startTime: day.startTime,
      bedtime: day.bedtime,
      breakMinutes: day.breakMinutes ?? DEFAULT_BREAK_MINUTES,
    });
    setEditingTimes(true);
  }

  function handleSaveTimes(e) {
    e.preventDefault();
    updateDaySettings(today, timesForm.startTime, timesForm.bedtime, Number(timesForm.breakMinutes) || DEFAULT_BREAK_MINUTES);
    setEditingTimes(false);
  }

  function handleStart(taskId) {
    startTask(today, taskId);
  }

  function handleComplete(taskId, action) {
    completeTask(today, taskId, action);
    if (action !== 'skipped') {
      setCelebrateId(taskId);
      setTimeout(() => setCelebrateId(null), 1000);
    }
  }

  // Drag and drop
  function handleDragStart(e, idx) {
    setDragIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
  }
  function handleDragOver(e, idx) {
    e.preventDefault();
    setDragOverIdx(idx);
  }
  function handleDrop(e, idx) {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) { setDragIdx(null); setDragOverIdx(null); return; }
    const workTasks = day.tasks.filter((t) => !t.isBreak);
    const reordered = [...workTasks];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(idx, 0, moved);
    // Interleave existing breaks back so resequenceWithBreaks can preserve their durations
    const existingBreaks = day.tasks.filter((t) => t.isBreak);
    const withBreaks = reordered.flatMap((t, i) =>
      i < reordered.length - 1 ? [t, existingBreaks[i] ?? null] : [t]
    ).filter(Boolean);
    const rescheduled = resequenceWithBreaks(withBreaks, day.startTime, day.bedtime, day.breakMinutes ?? DEFAULT_BREAK_MINUTES);
    reorderDayTasks(today, rescheduled);
    setDragIdx(null);
    setDragOverIdx(null);
  }
  function handleDragEnd() { setDragIdx(null); setDragOverIdx(null); }

  const workTasks = day ? day.tasks.filter((t) => !t.isBreak) : [];
  const completedCount = workTasks.filter((t) => t.status !== 'pending').length;
  const progress = workTasks.length > 0 ? completedCount / workTasks.length : 0;

  if (!day) {
    return (
      <div>
        <div className="day-setup-header">
          <h2>📅 {formatDateLong(today)}</h2>
          <p>Let's set up your day! 🎉</p>
        </div>

        <div className="card">
          <form onSubmit={handleSetupSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">🏃 Start Time</label>
                <input
                  className="form-input"
                  type="time"
                  value={setupForm.startTime}
                  onChange={(e) => setSetupForm((f) => ({ ...f, startTime: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">😴 Bedtime</label>
                <input
                  className="form-input"
                  type="time"
                  value={setupForm.bedtime}
                  onChange={(e) => setSetupForm((f) => ({ ...f, bedtime: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group" style={{ maxWidth: 90 }}>
                <label className="form-label">☕ Break (min)</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  max="30"
                  value={setupForm.breakMinutes}
                  onChange={(e) => setSetupForm((f) => ({ ...f, breakMinutes: e.target.value }))}
                />
              </div>
            </div>

            {state.taskTemplates.length > 0 ? (
              <div>
                <div className="section-title">Tasks for Today</div>
                <div className="task-select-list">
                  {state.taskTemplates.map((t) => {
                    const poke = getPokemon(t.pokemonId);
                    const isSelected = selected.has(t.id);
                    return (
                      <div
                        key={t.id}
                        className={`task-select-item${isSelected ? ' selected' : ''}`}
                        onClick={() => toggleTemplate(t.id)}
                        style={isSelected ? { borderColor: poke.color } : {}}
                      >
                        <div className={`task-select-check${isSelected ? ' selected' : ''}`}>
                          {isSelected && '✓'}
                        </div>
                        <PokemonBadge pokemonId={t.pokemonId} size={36} />
                        <div className="task-info">
                          <div className="task-name">{t.name}</div>
                          <div className="task-meta">{t.estimatedMinutes} min</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '20px 0' }}>
                <p className="text-muted text-sm">No task templates yet — go to ⚙️ My Tasks to add some first!</p>
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <button type="submit" className="btn btn-primary btn-full btn-lg">
                🎯 Auto-Schedule My Day!
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const startMins = timeToMinutes(day.startTime);
  const bedMins = timeToMinutes(day.bedtime);
  const dayDuration = bedMins - startMins;
  const timelineHeight = dayDuration * PX_PER_MIN;

  const hourMarkers = [];
  for (let m = 0; m <= dayDuration; m += 30) {
    const time = minutesToTime(startMins + m);
    hourMarkers.push({ offset: m, label: formatTime12(time) });
  }

  return (
    <div>
      <div className="day-setup-header">
        <h2>📅 {formatDateLong(today)}</h2>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {!editingTimes ? (
            <>
              <span className="text-sm text-muted">
                🏃 {formatTime12(day.startTime)} → 😴 {formatTime12(day.bedtime)}
              </span>
              {!day.locked && (
                <button className="btn btn-outline btn-sm" onClick={handleEditTimes} style={{ padding: '3px 10px', fontSize: '0.75rem' }}>
                  ✏️ Edit Times
                </button>
              )}
              {day.locked && <span className="locked-badge">🔒 Day Started</span>}
            </>
          ) : (
            <form onSubmit={handleSaveTimes} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-light)' }}>🏃</label>
              <input
                className="form-input"
                type="time"
                value={timesForm.startTime}
                onChange={(e) => setTimesForm((f) => ({ ...f, startTime: e.target.value }))}
                style={{ width: 120, padding: '5px 8px' }}
                required
              />
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-light)' }}>😴</label>
              <input
                className="form-input"
                type="time"
                value={timesForm.bedtime}
                onChange={(e) => setTimesForm((f) => ({ ...f, bedtime: e.target.value }))}
                style={{ width: 120, padding: '5px 8px' }}
                required
              />
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-light)' }}>☕</label>
              <input
                className="form-input"
                type="number"
                min="0"
                max="30"
                value={timesForm.breakMinutes}
                onChange={(e) => setTimesForm((f) => ({ ...f, breakMinutes: e.target.value }))}
                style={{ width: 64, padding: '5px 8px' }}
                title="Break minutes"
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>min break</span>
              <button type="submit" className="btn btn-green btn-sm">Save</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingTimes(false)}>Cancel</button>
            </form>
          )}
        </div>
      </div>

      {workTasks.length > 0 && (
        <div className="card" style={{ padding: '14px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span className="text-sm font-bold">Progress</span>
            <span className="text-sm text-muted">{completedCount}/{workTasks.length} tasks</span>
          </div>
          <div className="progress-bar-wrap">
            <div className="progress-bar-fill" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}

      {!day.locked && (
        <div className="card">
          <div className="section-title">Schedule</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-outline btn-sm" onClick={() => autoScheduleDay(today)}>
              🔄 Sync & Re-schedule
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => setShowAddModal(true)}>
              ➕ Add Task
            </button>
            <button
              className="btn btn-outline btn-sm"
              style={{ marginLeft: 'auto', color: '#f44336', borderColor: '#f44336' }}
              onClick={() => { if (confirm('Reset today and start over?')) resetDay(today); }}
            >
              🗑️ Reset Day
            </button>
          </div>

          {workTasks.map((task, idx) => {
            const poke = getPokemon(task.pokemonId);
            return (
              <div
                key={task.id}
                className={`task-item${dragIdx === idx ? ' dragging' : ''}${dragOverIdx === idx && dragIdx !== idx ? ' drag-over' : ''}`}
                draggable
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDrop={(e) => handleDrop(e, idx)}
                onDragEnd={handleDragEnd}
                style={{ borderColor: poke.color, background: poke.bg }}
              >
                <span className="drag-handle">⠿</span>
                <PokemonBadge pokemonId={task.pokemonId} size={40} />
                <div className="task-info">
                  <div className="task-name">{task.name}</div>
                  <div className="task-meta">{task.estimatedMinutes} min</div>
                </div>
                <div className="task-time">
                  {formatTime12(task.startTime)}
                  <br />
                  <span style={{ fontSize: '0.68rem' }}>{formatTime12(task.endTime)}</span>
                </div>
                <button
                  className="btn btn-outline btn-sm"
                  style={{ padding: '4px 8px', color: '#f44336', borderColor: '#f44336' }}
                  onClick={() => removeTaskFromDay(today, task.id)}
                  title="Remove"
                >✕</button>
              </div>
            );
          })}

          {workTasks.length === 0 && (
            <div className="empty-state" style={{ padding: '16px 0' }}>
              <p className="text-muted text-sm">No tasks yet! Click "Add Task" to add one.</p>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <button
              className="btn btn-green btn-full btn-lg"
              onClick={handleConfirmDay}
              disabled={workTasks.length === 0}
            >
              ✨ Start My Day! Let's Go!
            </button>
          </div>
        </div>
      )}

      {day.locked && (
        <div className="card">
          <div className="section-title">Today's Tasks</div>
          {workTasks.map((task) => {
            const poke = getPokemon(task.pokemonId);
            const isCelebrating = celebrateId === task.id;
            const isDone = ['on_time', 'extended', 'late_start', 'skipped'].includes(task.status);

            return (
              <div
                key={task.id}
                className="task-item"
                style={{
                  borderColor: poke.color,
                  background: isDone ? '#fafafa' : task.status === 'started' ? '#fffde7' : poke.bg,
                  opacity: task.status === 'skipped' ? 0.6 : 1,
                }}
              >
                <PokemonBadge pokemonId={task.pokemonId} size={40} />
                <div className="task-info">
                  <div className="task-name" style={{ textDecoration: task.status === 'skipped' ? 'line-through' : undefined }}>
                    {task.name}
                    {isCelebrating && <span className="confetti-emoji"> 🎉</span>}
                  </div>
                  <div className="task-meta">
                    {formatTime12(task.startTime)} – {formatTime12(task.endTime)} · {task.estimatedMinutes} min
                    {task.status === 'started' && task.startedAt && (
                      <span style={{ color: '#E65100', marginLeft: 6 }}>
                        ▶ Started {formatTime12(msToHHMM(task.startedAt))}
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  {isDone ? (
                    <>
                      <span className={`status-badge status-${task.status}`}>
                        {task.status === 'on_time'    && '⭐ On Time!'}
                        {task.status === 'extended'   && '⏰ Extended'}
                        {task.status === 'late_start' && '⏰ Late Start'}
                        {task.status === 'skipped'    && '❌ Skipped'}
                      </span>
                      <button
                        className="btn btn-outline btn-sm"
                        style={{ fontSize: '0.68rem', padding: '2px 6px' }}
                        onClick={() => resetTaskStatus(today, task.id)}
                      >undo</button>
                    </>
                  ) : task.status === 'started' ? (
                    <div className="complete-actions">
                      <button className="complete-btn ontime" onClick={() => handleComplete(task.id, 'complete')}>
                        ✅ Done!
                      </button>
                      <button className="complete-btn skip" onClick={() => handleComplete(task.id, 'skipped')}>
                        ❌ Skip
                      </button>
                    </div>
                  ) : (
                    <button className="complete-btn ontime" style={{ padding: '6px 14px' }} onClick={() => handleStart(task.id)}>
                      ▶ Start
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="card">
        <div className="section-title">Timeline View</div>
        <div className="timeline-container" style={{ height: timelineHeight + 40 }}>
          <div className="timeline-hour-labels">
            {hourMarkers.map((m, i) => (
              <div key={i} className="timeline-hour-label" style={{ top: m.offset * PX_PER_MIN }}>
                {m.label}
              </div>
            ))}
          </div>
          {hourMarkers.map((m, i) => (
            <div key={i} className="timeline-grid-line" style={{ top: m.offset * PX_PER_MIN }} />
          ))}
          <div className="timeline-blocks" style={{ height: timelineHeight }}>
            {day.tasks.map((task) => {
              const top = (timeToMinutes(task.startTime) - startMins) * PX_PER_MIN;
              const height = Math.max((timeToMinutes(task.endTime) - timeToMinutes(task.startTime)) * PX_PER_MIN - 2, 8);
              const poke = task.isBreak ? null : getPokemon(task.pokemonId);

              if (task.isBreak) {
                return (
                  <div
                    key={task.id}
                    className="timeline-block break-block"
                    style={{ top, height, cursor: day.locked ? 'default' : 'pointer' }}
                    onClick={(e) => handleBreakClick(e, task)}
                    title={day.locked ? undefined : 'Click to edit this break'}
                  >
                    ☕ {task.estimatedMinutes} min{!day.locked && ' ✏️'}
                  </div>
                );
              }

              return (
                <div
                  key={task.id}
                  className="timeline-block"
                  style={{
                    top,
                    height,
                    background: poke.bg,
                    borderLeftColor: poke.color,
                    opacity: task.status === 'skipped' ? 0.5 : 1,
                    cursor: 'pointer',
                  }}
                  onClick={() => setEditingTask(task)}
                  title="Click to edit"
                >
                  <div className="timeline-block-name">
                    {task.status === 'on_time'    && '⭐ '}
                    {task.status === 'extended'   && '⏰ '}
                    {task.status === 'late_start' && '⏰ '}
                    {task.status === 'started'    && '▶ '}
                    {task.status === 'skipped'    && '❌ '}
                    {task.name}
                  </div>
                  {height > 24 && (
                    <div className="timeline-block-sub">{task.estimatedMinutes} min ✏️</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showAddModal && (
        <AddTaskModal
          onSave={(task) => {
            addOneOffTask(today, { ...task, templateId: null });
            setShowAddModal(false);
          }}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {editingTask && (
        <AddTaskModal
          initial={editingTask}
          hideRecurrence
          onSave={({ name, estimatedMinutes, pokemonId }) => {
            updateScheduledTask(today, editingTask.id, { name, estimatedMinutes, pokemonId });
            setEditingTask(null);
          }}
          onClose={() => setEditingTask(null)}
        />
      )}

      {breakPopover && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 150 }}
            onClick={() => setBreakPopover(null)}
          />
          <form
            onSubmit={handleBreakSave}
            style={{
              position: 'fixed',
              left: breakPopover.x,
              top: breakPopover.y,
              zIndex: 160,
              background: 'white',
              border: '2px solid var(--blue)',
              borderRadius: 10,
              padding: '10px 12px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <span style={{ fontSize: '1rem' }}>☕</span>
            <input
              type="number"
              min="0"
              max="30"
              value={breakPopover.value}
              onChange={(e) => setBreakPopover((p) => ({ ...p, value: e.target.value }))}
              style={{ width: 52, padding: '5px 8px', border: '2px solid var(--border)', borderRadius: 6, fontSize: '0.9rem', fontWeight: 700 }}
              autoFocus
            />
            <span style={{ fontSize: '0.82rem', color: 'var(--text-light)', fontWeight: 600 }}>min break</span>
            <button type="submit" className="btn btn-green btn-sm">Save</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setBreakPopover(null)}>✕</button>
          </form>
        </>
      )}
    </div>
  );
}
