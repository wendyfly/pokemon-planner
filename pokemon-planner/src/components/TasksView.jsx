import React, { useState } from 'react';
import PokemonBadge from './PokemonBadge.jsx';
import AddTaskModal from './AddTaskModal.jsx';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function recurrenceLabel(rec) {
  if (rec.type === 'none') return 'One-time';
  if (rec.type === 'daily') return 'Every day';
  if (rec.type === 'weekly') {
    if (rec.days.length === 0) return 'Weekly (no days selected)';
    return rec.days.map((d) => DAY_NAMES[d]).join(', ');
  }
  return '';
}

export default function TasksView({ store }) {
  const { state, addTaskTemplate, updateTaskTemplate, removeTaskTemplate } = store;
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>⚙️ My Tasks</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
          ➕ Add Task
        </button>
      </div>

      {state.taskTemplates.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-pokemon">🎮</div>
          <h3>No tasks yet!</h3>
          <p>Add tasks that you do after school each day.</p>
          <div style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
              ➕ Add Your First Task
            </button>
          </div>
        </div>
      ) : (
        <div>
          {state.taskTemplates.map((t) => (
            <div key={t.id} className="template-item card" style={{ marginBottom: 10 }}>
              <PokemonBadge pokemonId={t.pokemonId} size={44} />
              <div className="template-info">
                <div className="template-name">{t.name}</div>
                <div className="template-meta">
                  ⏱ {t.estimatedMinutes} min · 🔁 {recurrenceLabel(t.recurrence)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setEditing(t)}
                >✏️</button>
                <button
                  className="btn btn-sm"
                  style={{ background: '#ffeaea', color: '#f44336', border: '1px solid #ffcdd2' }}
                  onClick={() => {
                    if (confirm(`Remove "${t.name}"?`)) removeTaskTemplate(t.id);
                  }}
                >🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <AddTaskModal
          onSave={(task) => { addTaskTemplate(task); setShowAdd(false); }}
          onClose={() => setShowAdd(false)}
        />
      )}

      {editing && (
        <AddTaskModal
          initial={editing}
          onSave={(task) => { updateTaskTemplate(editing.id, task); setEditing(null); }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
