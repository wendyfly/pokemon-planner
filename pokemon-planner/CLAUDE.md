# Pokemon Planner

A gamified daily task planner for children with a Pokémon-themed reward system. Kids plan their day, earn stars for completing tasks on time, and parents manage rewards via a PIN-protected control panel. All data persists in localStorage — no backend.

## Tech Stack

| Layer | Choice |
|---|---|
| UI | React 18 (functional components + hooks) |
| Build | Vite 5 |
| Language | JavaScript ES modules |
| State | Custom hook (`useStore`) + localStorage |
| Styling | Plain CSS (`src/index.css`) |
| Package manager | npm |

## Key Files & Directories

```
src/
  App.jsx              Root component; initializes store, routes between views
  useStore.js          All app state, mutations, localStorage persistence
  scheduler.js         Pure scheduling algorithm (autoSchedule, resequenceWithBreaks)
  utils.js             Pure date/time utilities (timeToMinutes, formatTime12, etc.)
  pokemon.js           Pokémon config data + sprite URL helpers
  index.css            Global styles
  components/
    TodayView.jsx      Main daily planning UI (largest component)
    TasksView.jsx      Recurring task template management
    WeeklyView.jsx     Weekly calendar overview
    MonthlyView.jsx    Monthly calendar overview
    Header.jsx         Navigation + star display
    AddTaskModal.jsx   Create/edit task template modal
    ParentModal.jsx    PIN-protected parent control panel
    PokemonBadge.jsx   Reusable Pokémon avatar component
```

## Build & Dev Commands

```bash
npm run dev       # Start Vite dev server
npm run build     # Production build
npm run preview   # Preview production build locally
```

No test runner is configured.

## Data Model

State shape (persisted to localStorage key `pokemon-planner-v1`):
- `taskTemplates[]` — recurring task definitions with recurrence rules
- `days{}` — keyed by `YYYY-MM-DD`; each day has `tasks[]`, `startTime`, `bedtime`, `breakMinutes`, `locked`
- `stars` — cumulative star count (float, earned by completing tasks on time)
- `parentPin` — 4-digit PIN string or null

Task statuses: `pending` → `started` → `on_time` | `late_start` | `extended` | `skipped`

## Adding new features or fixing bugs

**IMPORTANT** when you work on the new features or fixing bugs, create a git branch firstly.Then work on the changes in the branch for the reminder of the sessions. 

## Additional Documentation

| File | When to check |
|---|---|
| [.claude/docs/architectural_patterns.md](.claude/docs/architectural_patterns.md) | Before adding new state, components, or modifying scheduling logic |
