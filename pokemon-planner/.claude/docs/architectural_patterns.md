# Architectural Patterns

Patterns that appear across multiple files in this codebase.

---

## 1. Custom Hook as Single State Store

All app state lives in one custom hook (`useStore`) that exposes state and action methods as a plain object. Components destructure what they need; no Context API or external state library.

- `src/useStore.js:27` — hook definition; `useState(load)` initializes from localStorage
- `src/useStore.js:30-32` — `useEffect` auto-persists every state change via `save(state)`
- `src/App.jsx:11` — `const store = useStore()` at root; passed as prop to views
- `src/components/TodayView.jsx:17-19` — consumer destructures 15+ actions from `store`
- `src/components/TasksView.jsx` — destructures only the 3 actions it needs

---

## 2. Immutable Functional State Updates

Every mutation goes through `update((s) => ({ ...s, ... }))`. Mutations never mutate in place; they spread the previous state and return a new object.

- `src/useStore.js:34-39` — `update` wrapper: receives a function `(prev) => next`, calls `setState`
- `src/useStore.js:42-49` — `addTaskTemplate`: spreads state, appends to array with `nanoid()` id
- `src/useStore.js:52-58` — `updateTaskTemplate`: maps array, spreads matching item with changes
- `src/useStore.js:268-318` — `completeTask`: computes derived `status` and `starsEarned`, then spreads

---

## 3. Pure Function Modules

`scheduler.js` and `utils.js` are stateless — they take inputs and return outputs with no side effects. They are imported by both store and components.

- `src/scheduler.js:5-34` — `autoSchedule(tasks, startTime, bedtime)`: pure, returns new array
- `src/scheduler.js:37-68` — `resequenceWithBreaks(tasks, startTime, bedtime)`: pure, preserves break durations
- `src/scheduler.js:70-80` — `recomputeTimes(tasks, startTime, bedtime)`: pure time recomputation
- `src/utils.js:1-82` — date/time conversions all pure (`timeToMinutes`, `minutesToTime`, `formatTime12`, etc.)
- `src/useStore.js:99,122` — store calls `autoSchedule` and `resequenceWithBreaks` inside mutations

---

## 4. Configuration Object Constants

Static data is declared as module-level constants (arrays or objects), not computed at runtime. Accessor functions are co-located with the data.

- `src/useStore.js:7-12` — `DEFAULT_STATE`: initial shape for localStorage fallback
- `src/components/AddTaskModal.jsx:6-11` — `DEFAULT_FORM`: initial form values
- `src/components/Header.jsx:3-8` — `VIEWS`: array driving nav button rendering
- `src/pokemon.js:1-23` — `POKEMON_LIST`: all Pokémon config; `getPokemon()` and `getPokemonSprite()` are pure accessors co-located in same file
- `src/scheduler.js:3` — `DEFAULT_BREAK_MINUTES = 3`: exported constant, referenced in both store and components

---

## 5. Props Drilling (No Context API)

The store object is passed as a prop from `App` down to views. Views destructure only what they need. This is intentional — the app is small enough that Context overhead isn't warranted.

- `src/App.jsx:28` — `<TodayView store={store} />` passes full store
- `src/App.jsx:30` — `<WeeklyView state={store.state} onDayClick={...} />` passes only needed slice
- `src/components/TodayView.jsx:15` — accepts `{ store }` prop, destructures internally
- `src/components/ParentModal.jsx:5` — accepts `{ stars, parentPin, onSetPin, onDeduct, onClose }` as individual props

---

## 6. Conditional Modal Rendering

Modals are conditionally mounted with `{show && <Modal ... />}`. They receive an `onSave` callback and an `onClose` callback; callers handle both state update and hiding.

- `src/App.jsx:38-46` — `{showParent && <ParentModal onSetPin=... onDeduct=... onClose=... />}`
- `src/components/TodayView.jsx:510-517` — `{showAddModal && <AddTaskModal onSave={(d) => { addOneOffTask(...); setShowAddModal(false); }} onClose=... />}`
- `src/components/TasksView.jsx:71-84` — same modal reused for create and edit with different callbacks

---

## 7. Controlled Forms with Local State

Forms maintain their own local state. A `set(key, value)` helper or inline `setState` updates fields. Validation happens at submit, not on change. The validated object is passed to a callback; the form does not write to the store directly.

- `src/components/AddTaskModal.jsx:14-33` — `form` state, `set()` helper, validation at `handleSubmit` (empty name check, mins clamp)
- `src/components/ParentModal.jsx:7-12` — local `pin`, `newPin`, `confirmPin`, `deductAmount` state
- `src/components/ParentModal.jsx:57-64` — deduction validation: NaN check, positive check, sufficient-funds check
- `src/components/TodayView.jsx:23,51` — `setupForm` and `timesForm` as independent local state objects

---

## 8. Status Enum / Finite State Machine

Discrete string values represent task lifecycle states and UI modes. Transitions are computed from timing conditions, not stored as event logs.

- `src/useStore.js:94` — task initial status `'pending'` set on creation
- `src/useStore.js:278-301` — `completeTask` computes final status (`'on_time'`, `'late_start'`, `'extended'`, `'skipped'`) from timing math
- `src/components/TodayView.jsx:381` — `isDone` check: `['on_time','extended','late_start','skipped'].includes(task.status)`
- `src/components/ParentModal.jsx:6` — modal modes: `'locked'` | `'setup'` | `'parent'`; `pinStep`: `'enter'` | `'confirm'`
- `src/components/AddTaskModal.jsx:96` — recurrence type enum: `'none'` | `'daily'` | `'weekly'`

---

## 9. Derived / Computed Values at Render

Values that can be computed from props or state are recalculated on each render rather than stored. This avoids stale derived state.

- `src/components/TodayView.jsx:53` — `applicableTemplates` computed from `today` + `state.taskTemplates` on every render
- `src/components/TodayView.jsx:133-135` — `completedCount` and `progress` derived from `workTasks` array filter
- `src/useStore.js:69-76` — `getApplicableTemplates` is a pure `useCallback` that filters on call, not a stored list
- `src/components/ParentModal.jsx:67` — `displayStars` formatting computed inline

---

## 10. HTML5 Native Drag & Drop

Task reordering uses the browser's built-in drag API. Two state fields (`dragIdx`, `dragOverIdx`) drive visual feedback. On drop, work tasks are reordered, breaks are interleaved, and the store is updated once.

- `src/components/TodayView.jsx:25-26` — `dragIdx` and `dragOverIdx` local state
- `src/components/TodayView.jsx:106-131` — four handlers: `handleDragStart`, `handleDragOver`, `handleDrop`, `handleDragEnd`
- `src/components/TodayView.jsx:114-129` — drop logic: splice work tasks, re-interleave breaks, call `resequenceWithBreaks`, then `reorderDayTasks`
