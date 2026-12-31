# AgriConnect Backend Work Plan (Shared Rules 0.1–0.6 & Member 1)

## 0.1 Start
- `cp .env.example .env`
- `docker compose up --build -d`
- `docker compose down -v` (reset the database to the shared test data)
- `git switch main && git pull && git switch -c feature/<your-module>`
- API base URL: `http://localhost:3000/api`. Unbuilt endpoints return `501 NOT_IMPLEMENTED`.

## 0.2 Folder Structure & Data Flow
- `routes.js` receives the request and calls `service.js`.
- `service.js` checks rules and throws `AppError` on errors.
- `db.js` runs SQL with `?` placeholders using `mysql2/promise`.
- Endpoint service functions receive `{ user, params, query, body }`.
- Normal responses: `{"data": ...}`. List responses: `{"data": [...], "meta": {"page": 1, "limit": 20, "total": ...}}`.
- Only the owner writes to a table; to change another module's data, call that owner's function.

## 0.4 Error Handling
- Throw `new AppError(statusCode, code, message)`:
  - `400 VALIDATION_ERROR`: missing or invalid input / bad JSON
  - `401 UNAUTHORIZED`: missing/invalid token, wrong password/PIN
  - `403 FORBIDDEN`: role or account status not allowed
  - `404 NOT_FOUND`: missing record or not owned by user
  - `409 CONFLICT`: duplicate (`ER_DUP_ENTRY`) or invalid state transition
  - `429 TOO_MANY_ATTEMPTS`: PIN lock or daily limit
  - `500 SERVER_ERROR`: unexpected error (logged, no internal details returned)
  - `501 NOT_IMPLEMENTED`: not built yet

## 0.5 Shared Test Accounts & Seed Data
- Password for all: `Test1234!`; USSD PIN (all except admin): `1234`
  - `1`: `admin@test.com` (`admin`, `verified`)
  - `2`: `producer@test.com` (`producer`, `verified`)
  - `3`: `buyer@test.com` (`buyer`, `verified`)
  - `4`: `pending@test.com` (`producer`, `pending`)

## 0.6 Testing
- Generate a test token:
  ```bash
  docker compose exec api node -e "console.log(require('jsonwebtoken').sign({id:2}, process.env.JWT_SECRET, {expiresIn:'1d'}))"
  ```
- Run automated tests:
  ```bash
  docker compose exec api node --test tests/
  ```

