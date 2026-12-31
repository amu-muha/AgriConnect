# AgriConnect

AgriConnect is a full-stack agricultural marketplace and price-discovery platform connecting farmers, buyers, and logistics providers, with web and USSD access.

## Getting Started

### Running with Docker (Recommended for Team)

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Start all services (MySQL 8.4, Express API, React client):
   ```bash
   docker compose up --build -d
   ```
3. To reset the database to the shared seed data:
   ```bash
   docker compose down -v
   ```
4. Access the apps:
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3000/api`
   - Health check: `http://localhost:3000/api/health`

### Running Tests

Run automated Node tests inside the `api` container:
```bash
docker compose exec api node --test tests/<test-file>.test.js
```
