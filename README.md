# BetaSchool Frontend

Production-ready frontend for the BetaSchool multi-tenant school management platform.

## Tech Stack

- **React 18** — UI framework (hooks-based, no class components)
- **Vite 5** — build tool and dev server
- **Vanilla CSS-in-JS** — zero-dependency styling (no Tailwind, no styled-components)
- **Native `fetch`** — no Axios dependency, custom API client

## Architecture Overview

```
src/
├── App.jsx          # Single-file application — all components, hooks, API client
├── main.jsx         # React DOM entry point
├── api/             # Typed API client (TypeScript version)
│   └── index.ts
├── types/           # TypeScript type definitions
│   └── index.ts
├── context/         # Auth context (TypeScript version)
│   └── AuthContext.tsx
└── hooks/           # Custom React hooks (TypeScript version)
    └── index.ts
```

> **Note:** `App.jsx` is the complete working application in a single file for easy deployment. The `api/`, `types/`, `context/`, and `hooks/` directories contain the TypeScript equivalents for a team codebase that benefits from strong typing.

## Quick Start

### Prerequisites
- Node.js 18+
- BetaSchool backend running at `http://localhost:8080`

### Install & Run

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Environment

Copy `.env.example` to `.env.local`:

```bash
cp .env .env.local
```

The default API URL (`http://localhost:8080/api/v1`) works for local development without any configuration changes.

## Role-Based Views

| Role | Pages Available |
|------|----------------|
| `SYSTEM_ADMIN` | Dashboard, Schools Management |
| `SCHOOL_ADMIN` | Dashboard, Sessions, Classes, Subjects, Teachers, Students, Examinations, User Accounts |
| `TEACHER` | Dashboard, My Classes, Enter Results |
| `STUDENT` | Dashboard, My Subjects, Report Card, Transcript |

## Key Design Decisions

### Authentication
- JWT stored in `sessionStorage` (per-tab, cleared on tab close)  
- Token parsed client-side to extract role/schoolId without extra API call
- `auth:expired` custom event triggers automatic logout on 401 responses

### State Management
- No Redux/Zustand — React Context for auth, local state + custom hooks for data
- `useFetch(fetcher, deps)` — declarative data fetching with loading/error states
- `useAsync()` — imperative async operations (form submissions, mutations)

### Optimistic UX
- Modals close immediately after successful mutation
- Parent components call `refetch()` to sync server state
- Toast-style inline success/error feedback

### API Client
- Single `request()` function handles all methods
- Automatic `Authorization` header injection
- Centralized 401 handling with event dispatch

## Dev Seed Login

```
Email:    admin@betaschool.io
Password: changeme
Role:     SYSTEM_ADMIN
```

Use this to register your first school, then log in as the school admin.

## Recommended Workflow (First-Time Setup)

1. Login as `admin@betaschool.io` → Schools → Register School
2. Login as the new school admin
3. Sessions → Create Session → Set as Current → Open Classes
4. Subjects → Create subjects (Math, English, etc.)
5. Classes → Select a class-session → Add subjects + create terms (1, 2, 3)
6. Teachers → Add teachers → Assign to class sessions + subjects → Create login accounts
7. Students → Add students → Enroll in class sessions → Create login accounts
8. Examinations → Create exams per term → Enter/bulk-enter results

## Production Deployment

```bash
npm run build
# Deploy the `dist/` folder to your static host (Netlify, Vercel, nginx, etc.)
```

For nginx, add this to your server block to support client-side routing:
```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

Update `VITE_API_BASE_URL` in your production environment to point to your deployed API.

---

*BetaSchool Frontend v1.0 — Built for BetaSchool Backend v1.0*
