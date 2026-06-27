# ShiftFlow

A workforce management app for shift scheduling, inventory tracking, project management, and team messaging. Built with privacy in mind -- workers only see their own schedule (Italy labor law compliant).

## Features

- **My Schedule** -- Workers see only their own shifts and hours
- **Team Schedule** -- Managers see full team schedule with visual shift grid
- **Income** -- Daily revenue tracking with weekly charts (manager only)
- **Inventory** -- Stock levels with auto-status (In Stock / Low / Out / Missing)
- **Projects** -- Create projects, assign leads, track progress
- **Chat** -- Direct messages and group chats with message deletion
- **Access Control** -- Manager sets per-worker permissions

## Tech Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- React Router
- Recharts (charts)
- date-fns

## Getting Started

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build
```

## Default Login

| Role | Username | Password |
|------|----------|----------|
| Manager | `JURI` | `JURI` |

Workers log in with their name (set up by manager in Access Control).

## Project Structure

```
src/
  components/     -- Layout, ToastContainer
  context/        -- AppContext (state management)
  hooks/          -- useToast
  lib/            -- utils
  pages/          -- Login, MySchedule, TeamSchedule, Income, Inventory, Projects, Chat, AccessControl
  types/          -- TypeScript types
```

## License

MIT
