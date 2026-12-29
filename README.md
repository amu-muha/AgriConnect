# AgriConnect

AgriConnect is a full-stack agricultural marketplace and price-discovery platform connecting farmers, buyers, and logistics providers, with web and USSD access.

## Project Structure

```text
agriconnect/
├── client/                  # React frontend
│   └── src/
│       ├── app/             # Routes, layout (lead)
│       ├── shared/          # Reusable UI components & API helper
│       └── features/        # Feature-based modules
├── server/                  # Express backend
│   ├── src/
│   │   ├── app.js           # Connects all modules (lead)
│   │   ├── config/          # Database & environment config
│   │   ├── middleware/      # Auth, roles, error handling
│   │   └── modules/         # Domain modules + USSD
│   ├── migrations/          # Database table migrations
│   └── tests/               # Backend tests
├── docs/                    # SRS/SDS & API documentation
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### Running with Docker (Recommended for Team)

1. Copy `.env.example` to `.env` (optional; sensible defaults are configured in `docker-compose.yml`).
2. Start all services (PostgreSQL, Express backend, React frontend):
   ```bash
   docker compose up --build
   ```
3. Access the apps:
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/health`

### Running Locally (Without Docker)

1. Copy `.env.example` to `.env` and fill in your environment variables.
2. Install dependencies in `server/` and `client/`.
3. Run database migrations from `server/migrations/`.
4. Start the backend and frontend development servers.
