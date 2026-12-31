# AgriConnect

AgriConnect is a full-stack agricultural marketplace and price-discovery platform connecting farmers, buyers, and logistics providers, with web and USSD access.

## Getting Started

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Start all services (MySQL 8.4, Express API on `3000`, React web client on `5173`):
   ```bash
   docker compose up --build -d
   ```
3. Verify the API health check:
   ```bash
   curl http://localhost:3000/api/health
   ```
4. Reset the database to the shared seed data at any time:
   ```bash
   docker compose down -v && docker compose up --build -d
   ```

## Folder Owners

| Member | Backend (`server/src/`) | Frontend (`client/src/`) |
| --- | --- | --- |
| Member 1 (Lead) | `app.js`, `config/`, `middleware/`, `utils/`, `tests/helpers.js` | `app/`, `shared/` |
| Member 2 | `modules/auth/` | `features/auth/` |
| Member 3 | `modules/listings/` | `features/listings/` |
| Member 4 | `modules/search/`, `modules/delivery/` | `features/search/`, `features/delivery/` |
| Member 5 | `modules/prices/`, `modules/notifications/` | `features/prices/`, `features/notifications/` |
| Member 6 | `modules/offers/` | `features/offers/` |
| Member 7 | `modules/ussd/` | `features/ussd-demo/` |
| Member 8 | `modules/admin/` | `features/admin/` |

## Branch & Pull Request Workflow

1. Sync `main` and create a feature branch:
   ```bash
   git switch main && git pull && git switch -c feature/<your-module>
   ```
2. Only edit your own module folder (`routes.js`, `service.js`, `db.js`) and your own tests (`server/tests/memberN.test.js`).
3. Run tests inside the `api` container before opening a PR:
   ```bash
   docker compose exec api node --test tests/
   ```
4. Push your branch and open a Pull Request targeting `main` using `.github/pull_request_template.md`. Member 1 reviews and merges PRs.

## Database Changes

- Schema: [server/migrations/001_schema.sql](server/migrations/001_schema.sql)
- Shared seed data: [server/migrations/002_seed.sql](server/migrations/002_seed.sql)
- Only the table owner writes to a table; cross-module updates call the owner module's exported service function.
- After any migration change, recreate the MySQL volume with `docker compose down -v && docker compose up --build -d`.

## Documentation

- Backend work plan & shared rules: [docs/backend-work-plan.md](docs/backend-work-plan.md)
