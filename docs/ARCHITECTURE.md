# LearnHub — Architecture & Technical Design

**Tagline:** Learn Smarter. Grow Faster.

## 1. Proposed Project Structure

```text
LearnHub-App/
├── backend/                          # Java 21 + Spring Boot 3.4 REST API
│   ├── src/main/java/com/learnhub/
│   │   ├── LearnHubApplication.java
│   │   ├── config/                   # Security, CORS, OpenAPI, Auditing configs
│   │   ├── common/                   # Shared API responses, exceptions, pagination
│   │   ├── ai/                       # Modular AI-ready abstraction (interfaces + demo impl)
│   │   │   ├── AiTutorService.java
│   │   │   ├── DemoAiTutorService.java
│   │   │   └── dto/
│   │   ├── auth/                     # (Phase 2) JWT, AuthController, AuthService
│   │   ├── user/                     # (Phase 2) User, Role, Profile
│   │   ├── course/                   # (Phase 3) Category, Course, Module, Lesson, Enrollment
│   │   ├── quiz/                     # (Phase 4) Quiz, Question, Options, Attempts, Answers
│   │   ├── gamification/             # (Phase 4) Points, Streaks, Achievements, Goals
│   │   └── dashboard/                # (Phase 2-4) Student, Instructor, Admin aggregations
│   ├── src/main/resources/
│   │   ├── application.yml           # Shared env-driven config
│   │   ├── application-dev.yml       # Local development overrides
│   │   ├── application-prod.yml      # Production hardening
│   │   └── db/migration/
│   │       └── V1__initial_schema.sql
│   ├── src/test/
│   ├── Dockerfile
│   └── pom.xml
├── frontend/                         # React + TypeScript + Vite + Tailwind CSS
│   ├── public/
│   ├── src/
│   │   ├── app/                      # App shell, routes, providers (Theme, Auth)
│   │   ├── components/
│   │   │   ├── ui/                   # Reusable design-system primitives (Button, Card, Badge, Input)
│   │   │   ├── layout/               # Navbar, Footer, ThemeToggle
│   │   │   └── landing/              # Hero, Features, PopularCourses, HowItWorks, Testimonials, CTA
│   │   ├── pages/                    # LandingPage, AboutPage, CoursesPreviewPage (+ future Dashboards)
│   │   ├── data/                     # Clearly labelled demo catalog data for public preview
│   │   ├── lib/                      # API client, utils, cn helper
│   │   ├── types/                    # Shared TypeScript interfaces
│   │   ├── index.css                 # Tailwind directives & CSS design tokens
│   │   └── main.tsx
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
├── docs/
│   └── ARCHITECTURE.md
├── docker-compose.yml
├── .env.example
└── README.md
```

## 2. System Architecture

```mermaid
flowchart LR
    Client["React + TypeScript SPA<br/>(Vite + Tailwind + Framer Motion)"]
    API["Spring Boot 3.4 REST API<br/>(Spring Security + JWT + JPA)"]
    DB[("PostgreSQL 16<br/>(Flyway Migrations)")]
    AI["AI Service Interface<br/>(AiTutorService)"]
    DemoAI["DemoAiTutorService<br/>(Clearly Labelled Demo Mode)"]
    FutureAI["Future Python FastAPI<br/>AI Microservice / LLM API"]

    Client -->|HTTPS / JSON + Bearer JWT| API
    API -->|Spring Data JPA / Hibernate| DB
    API --> AI
    AI -.->|Default when no key configured| DemoAI
    AI -.->|Future REST adapter| FutureAI
```

### Key Architectural Principles
1. **Clean separation of concerns**: Frontend SPA communicates solely via versioned/structured REST APIs (`/api/**`).
2. **Backend-authoritative state**: Quiz grading, points, streaks, and achievements are always computed and persisted on the server inside PostgreSQL transactions.
3. **AI-ready without premature complexity**: `AiTutorService` decouples domain logic from AI providers. Initially, `DemoAiTutorService` returns transparently labelled demo responses. Later, a `RestClient`-based adapter can connect to a Python FastAPI service or external LLM API with zero business-logic changes.
4. **Environment-driven security**: No hardcoded secrets, API keys, or production passwords anywhere in source code.

## 3. Database Entity Design (PostgreSQL + Flyway)

Implemented in `backend/src/main/resources/db/migration/V1__initial_schema.sql`:

| Entity / Table | Purpose | Key Relationships |
|---|---|---|
| `roles` | Role definitions (`STUDENT`, `INSTRUCTOR`, `ADMIN`) | M:N with `users` via `user_roles` |
| `users` | Accounts, hashed password, profile metadata, status | `user_roles`, `enrollments`, `learning_streaks` |
| `categories` | Course categories (Programming, Languages, Web Dev, etc.) | 1:N with `courses` |
| `courses` | Course metadata, difficulty, status (`DRAFT`, `PUBLISHED`, `ARCHIVED`) | Belongs to `users` (instructor) & `categories` |
| `modules` | Ordered sections within a course | Belongs to `courses` (1:N) |
| `lessons` | Text/media/interactive lessons with XP reward & duration | Belongs to `modules` (1:N) |
| `enrollments` | Student enrollment record, progress %, completion timestamp | Unique (`user_id`, `course_id`) |
| `lesson_progress` | Per-user lesson completion & time spent | Unique (`user_id`, `lesson_id`) |
| `quizzes` | Assessments attached to a course or module | Passing score, time limit, instructions |
| `questions` | `MULTIPLE_CHOICE`, `TRUE_FALSE`, `FILL_BLANK` | Belongs to `quizzes`, explanation field |
| `quiz_options` | Answer choices with `is_correct` flag | Belongs to `questions` |
| `quiz_attempts` | Submitted attempt score, pass/fail, time taken | Belongs to `users` & `quizzes` |
| `quiz_answers` | Per-question user response & correctness | Belongs to `quiz_attempts` & `questions` |
| `achievements` | Badge catalog, criteria key, icon, XP reward | 1:N with `user_achievements` |
| `user_achievements` | Awarded badges per user with earned timestamp | Unique (`user_id`, `achievement_id`) |
| `learning_streaks` | Current streak, longest streak, daily goal, total XP | 1:1 with `users` |
| `ai_conversations` | Saved AI tutor conversation threads | Belongs to `users`, optional `courses`/`lessons` |
| `ai_messages` | User & assistant messages with `is_demo` flag | Belongs to `ai_conversations` |

All tables include auditing timestamps (`created_at`, `updated_at` where mutable) and indexes on foreign keys, lookup slugs, and frequently filtered columns.

## 4. Implementation Roadmap

- **Phase 1 — Architecture & Foundation (Current)**
  - Project structure, Docker Compose, `.env.example`, PostgreSQL Flyway schema (`V1__initial_schema.sql`).
  - Spring Boot skeleton with security baseline, CORS, exception handling, health endpoint, and `AiTutorService` interface.
  - React + TypeScript + Vite + Tailwind design system (light default + dark mode).
  - Public landing page (Hero, Features, Popular Courses, How It Works, Sample Testimonials, CTA, Footer), Course Catalog preview, and About LearnHub page.
- **Phase 2 — Authentication & Role-Based Dashboards**
  - Registration, login, logout, JWT access/refresh flow, BCrypt hashing, forgot-password scaffold.
  - Protected routes & RBAC (`STUDENT`, `INSTRUCTOR`, `ADMIN`).
  - Student, Instructor, and Admin dashboards wired to live backend endpoints.
- **Phase 3 — Course & Interactive Learning Management**
  - Full CRUD for instructors, browse/search/filter/enroll for students.
  - Interactive lesson player (text, resources, embedded checks, previous/next navigation, persistent completion).
  - Safe dev-only seed data for the 5 sample courses (English Communication, Java Programming, Python Fundamentals, Web Development, Digital Skills).
- **Phase 4 — Assessments & Gamification**
  - Multi-format quizzes (MCQ, True/False, Fill-in-the-blanks) with server-side grading and explanations.
  - Attempt history, XP points, daily goals, streaks, and milestone achievement badges.
- **Phase 5 — AI Learning Assistant**
  - Full AI Tutor chat interface linked to lessons/quizzes.
  - Persistent conversation history in PostgreSQL.
  - Clearly labelled demo mode + pluggable REST adapter for future Python FastAPI / LLM service.
- **Phase 6 — Quality, Testing & Deployment**
  - JUnit/MockMvc backend tests, Vitest/Testing Library frontend tests.
  - Security & responsive audit, production Docker build verification, deployment guide.

## 5. Development & Deployment Requirements

### Local Development
- **Java:** OpenJDK 21 LTS
- **Node.js:** v20+ (v23 verified locally) with npm 10+
- **Docker:** Docker Desktop (recommended for PostgreSQL 16) or local PostgreSQL 16 instance
- **Maven:** Global `mvn` or the included Maven configuration (Docker builds use `maven:3.9-eclipse-temurin-21`)

### Environment Variables
See [`.env.example`](../.env.example) for all required and optional variables (`DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `AI_MODE`, `VITE_API_BASE_URL`, etc.).

### Deployment Compatibility
- **Frontend:** Static Vite build (`dist/`) served via Nginx Docker image, Vercel, Netlify, or Cloudflare Pages.
- **Backend:** Containerized Spring Boot JAR compatible with Railway, Render, Fly.io, AWS ECS, or Azure Container Apps.
- **Database:** Standard PostgreSQL 16 compatible with Neon, Supabase, AWS RDS, or Railway Postgres.
