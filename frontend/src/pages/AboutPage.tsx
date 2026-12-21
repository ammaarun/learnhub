import { useEffect, useState } from 'react';
import { Bot, CheckCircle2, Clock, Database, ShieldCheck, Server } from 'lucide-react';
import { checkBackendHealth, HealthResponse } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

const ROADMAP_PHASES = [
  {
    phase: 'Phase 1',
    title: 'Architecture, Design System & Public Website',
    status: 'Completed',
    done: true,
    items: [
      'React + TypeScript + Vite + Tailwind design system (light & dark mode)',
      'Public landing page, sample course catalog, and About LearnHub page',
      'Spring Boot 3.4 skeleton with Flyway PostgreSQL schema (18 tables)',
      'Docker Compose, .env.example & modular AiTutorService interface',
    ],
  },
  {
    phase: 'Phase 2',
    title: 'Authentication & Role-Based Dashboards',
    status: 'Upcoming',
    done: false,
    items: [
      'JWT auth, BCrypt hashing, registration, login & protected routes',
      'RBAC for STUDENT, INSTRUCTOR, and ADMIN roles',
      'Live Student, Instructor & Admin dashboards backed by PostgreSQL',
    ],
  },
  {
    phase: 'Phase 3',
    title: 'Course Management & Interactive Learning',
    status: 'Upcoming',
    done: false,
    items: [
      'Full course, module & lesson CRUD for instructors',
      'Enrollment, search, filtering & persistent lesson completion',
      'Dev-only seed data for the 5 flagship courses',
    ],
  },
  {
    phase: 'Phase 4',
    title: 'Quiz Engine & Gamification',
    status: 'Upcoming',
    done: false,
    items: [
      'MCQ, true/false & fill-in-the-blank quizzes with server-side grading',
      'Attempt history, answer explanations, XP points & daily streaks',
      'Milestone badges and certificate-ready architecture',
    ],
  },
  {
    phase: 'Phase 5',
    title: 'AI Learning Assistant',
    status: 'Upcoming',
    done: false,
    items: [
      'Interactive AI tutor chat with saved PostgreSQL conversation history',
      'Transparent demo mode + pluggable REST adapter for future FastAPI AI service',
    ],
  },
  {
    phase: 'Phase 6',
    title: 'Testing, Security & Deployment',
    status: 'Upcoming',
    done: false,
    items: [
      'Backend JUnit/MockMvc & frontend Vitest test suites',
      'Security audit, responsive QA, and production deployment guide',
    ],
  },
];

export function AboutPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    checkBackendHealth().then((result) => {
      if (active) {
        setHealth(result);
        setChecked(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="py-14 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <Badge variant="accent">About LearnHub</Badge>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Built like a production EdTech SaaS product
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            LearnHub is designed to serve as a working EdTech demonstration, a portfolio-grade
            full-stack project, and an extensible foundation for real-world client products. Every
            architectural decision prioritizes security, maintainability, and clean separation of
            concerns.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <Card className="p-6">
            <Server className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Java Spring Boot Backend
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Java 21, Spring Boot 3.4, Spring Security, Spring Data JPA, Hibernate, and strict
              server-side validation for quiz grading and gamification.
            </p>
          </Card>

          <Card className="p-6">
            <Database className="h-6 w-6 text-accent-600 dark:text-accent-400" />
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              PostgreSQL &amp; Flyway
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Normalized relational schema spanning users, roles, courses, modules, lessons,
              quizzes, attempts, achievements, streaks, and AI conversations.
            </p>
          </Card>

          <Card className="p-6">
            <Bot className="h-6 w-6 text-amber-500" />
            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Future AI Microservice Ready
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Clean <code className="font-mono text-xs">AiTutorService</code> interface decouples
              business logic from providers so a Python FastAPI AI service can be plugged in later.
            </p>
          </Card>
        </div>

        {/* Live API Health check indicator */}
        <Card className="mt-8 flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Backend API Status (<code className="font-mono text-xs">/api/health</code>)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {!checked
                  ? 'Checking connection...'
                  : health
                    ? `Connected · Service: ${health.service} · AI Mode: ${health.aiMode}`
                    : 'Offline (start Spring Boot / Docker Compose to connect live API)'}
              </p>
            </div>
          </div>
          <Badge variant={health ? 'accent' : 'neutral'}>
            {!checked ? 'Checking' : health ? 'Online' : 'Not Running'}
          </Badge>
        </Card>

        {/* Phased Roadmap */}
        <div id="roadmap" className="mt-16 scroll-mt-24">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Phased Implementation Roadmap
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Features are only marked complete once implemented, verified, and integrated.
          </p>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {ROADMAP_PHASES.map((item) => (
              <Card key={item.phase} className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                    {item.phase}
                  </span>
                  <Badge variant={item.done ? 'accent' : 'neutral'}>
                    {item.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    {item.status}
                  </Badge>
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  {item.items.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
