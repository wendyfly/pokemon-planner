import React, { useState } from 'react';
import { useStore } from './useStore.js';
import Header from './components/Header.jsx';
import TodayView from './components/TodayView.jsx';
import WeeklyView from './components/WeeklyView.jsx';
import MonthlyView from './components/MonthlyView.jsx';
import TasksView from './components/TasksView.jsx';
import ParentModal from './components/ParentModal.jsx';

export default function App() {
  const store = useStore();
  const [view, setView] = useState('today');
  const [showParent, setShowParent] = useState(false);

  function handleDayClick(dateStr) {
    setView('today');
  }

  return (
    <div>
      <Header
        view={view}
        setView={setView}
        stars={store.state.stars}
        onParentClick={() => setShowParent(true)}
      />
      <div className="app-body">
        {view === 'today' && <TodayView store={store} />}
        {view === 'week' && (
          <WeeklyView state={store.state} onDayClick={handleDayClick} />
        )}
        {view === 'month' && (
          <MonthlyView state={store.state} onDayClick={handleDayClick} />
        )}
        {view === 'tasks' && <TasksView store={store} />}
      </div>

      {showParent && (
        <ParentModal
          stars={store.state.stars}
          parentPin={store.state.parentPin}
          onSetPin={store.setParentPin}
          onDeduct={store.deductStars}
          onClose={() => setShowParent(false)}
        />
      )}
    </div>
  );
}
