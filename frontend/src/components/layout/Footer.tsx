import { Link } from 'react-router-dom';
import { Github, GraduationCap, Linkedin, Mail } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-accent-500 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Learn<span className="text-brand-600 dark:text-brand-400">Hub</span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Learn Smarter. Grow Faster. An interactive, AI-ready EdTech platform combining
              structured courses, real quizzes, gamified streaks, and a modular Spring Boot +
              PostgreSQL architecture.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="mailto:hello@learnhub.example"
                aria-label="Email LearnHub"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-brand-300 hover:text-brand-600 dark:border-slate-800 dark:text-slate-400 dark:hover:text-brand-300"
              >
                <Mail className="h-4 w-4" />
              </a>
              <a
                href="#top"
                aria-label="LearnHub GitHub placeholder"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-brand-300 hover:text-brand-600 dark:border-slate-800 dark:text-slate-400 dark:hover:text-brand-300"
              >
                <Github className="h-4 w-4" />
              </a>
              <a
                href="#top"
                aria-label="LearnHub LinkedIn placeholder"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-brand-300 hover:text-brand-600 dark:border-slate-800 dark:text-slate-400 dark:hover:text-brand-300"
              >
                <Linkedin className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a href="/#features" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Features
                </a>
              </li>
              <li>
                <Link to="/courses" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Explore Courses
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-brand-600 dark:hover:text-brand-300">
                  How It Works
                </a>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-600 dark:hover:text-brand-300">
                  About LearnHub
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Architecture</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  to="/about#roadmap"
                  className="hover:text-brand-600 dark:hover:text-brand-300"
                >
                  Implementation Roadmap
                </Link>
              </li>
              <li>
                <span className="text-slate-500 dark:text-slate-500">
                  Spring Boot 3.4 &middot; Java 21
                </span>
              </li>
              <li>
                <span className="text-slate-500 dark:text-slate-500">
                  PostgreSQL 16 &middot; Flyway
                </span>
              </li>
              <li>
                <span className="text-slate-500 dark:text-slate-500">
                  React &middot; TypeScript &middot; Vite
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} LearnHub. Built as an interactive EdTech platform.</p>
          <p>Phase 1 Demo Preview &mdash; Sample course &amp; testimonial content clearly labelled.</p>
        </div>
      </div>
    </footer>
  );
}
