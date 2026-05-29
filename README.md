# Ayed Academy ERP

Full-stack ERP: React (Vite) frontend + Express + SQLite backend.

## Requirements

- **Node.js LTS** (includes `npm`). If `npm` is not recognized, install from https://nodejs.org or run:
  ```powershell
  winget install OpenJS.NodeJS.LTS
  ```
  Then **close and reopen** PowerShell (or Cursor terminal).

## Quick start

```bash
# Install frontend + root tools
npm install

# Install backend
npm install --prefix server

# Seed database (first time)
npm run seed --prefix server

# Run API + frontend together
npm run dev:all
```

- Frontend: http://localhost:5173
- API: http://localhost:3001

## Demo login

| Field | Value |
|-------|--------|
| Email | `ceo01@ayed.academy` (or username `ceo01`) |
| Password | `Ayed123!` |

All seeded employees use the same password pattern: `{username}@ayed.academy` / `Ayed123!`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Frontend only |
| `npm run dev:server` | API only |
| `npm run dev:all` | Both |
| `npm run seed --prefix server -- --force` | Re-seed database |
