# LearnHub — Learn Smarter. Grow Faster.

An AI-ready, interactive EdTech learning platform built with **React, TypeScript, Tailwind CSS, Spring Boot, PostgreSQL, and Flyway**.

> **Status:** Phases 1–3 Implemented (Architecture, Flyway Schema, Public Website, JWT Auth, RBAC Dashboards, Course Management, Enrollment & Interactive Lesson Player). Backend build/integration testing requires Docker Compose or Maven. Phases 4–6 are on the roadmap in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React
- **Backend:** Java 21, Spring Boot 3.4, Spring Security, Spring Data JPA, Hibernate, Flyway
- **Database:** PostgreSQL 16
- **AI Architecture:** Modular `AiTutorService` interface (demo mode by default; ready for a future Python FastAPI microservice or external LLM API)
- **Containerization:** Docker & Docker Compose

## Project Structure

```text
LearnHub-App/
├── backend/            # Spring Boot 3.4 REST API & Flyway migrations
├── frontend/           # React + TypeScript + Vite + Tailwind CSS SPA
├── docs/               # Architecture & technical documentation
├── docker-compose.yml  # PostgreSQL + Backend + Frontend orchestration
└── .env.example        # Environment variable template (no hardcoded secrets)
```

## Quick Start

### 1. Configure Environment
```bash
cp .env.example .env
```
Update values in `.env` as needed (especially `JWT_SECRET` and database credentials for non-local environments).

### 2. Run Frontend Locally
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Run Database & Backend with Docker
```bash
docker compose up -d postgres
```
And build/run the full stack:
```bash
docker compose up --build
```
The backend health endpoint is available at `http://localhost:8080/api/health`.

## Documentation

- [Architecture & Database Entity Design](docs/ARCHITECTURE.md)
- [Environment Variables Template](.env.example)

## Security Note

Never commit `.env` files, API keys, JWT secrets, or production credentials. Demo accounts and seed data are restricted to the `dev` Spring profile and are clearly labelled in the UI.
