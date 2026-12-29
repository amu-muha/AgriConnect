# AgriConnect SRS & SDS Overview

## System Overview
AgriConnect enables farmers to list produce, check market prices, negotiate offers, and coordinate deliveries via a React web client or USSD interface backed by an Express API.

## Architecture
- **Client**: Feature-sliced React application (`client/src/features/*`, `shared/`, `app/`).
- **Server**: Modular Express application (`server/src/modules/*`) with centralized middleware and PostgreSQL migrations.
