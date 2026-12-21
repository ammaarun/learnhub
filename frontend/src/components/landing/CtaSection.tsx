import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';

export function CtaSection() {
  return (
    <section className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-accent-700 px-6 py-14 text-center text-white shadow-elevated sm:px-12 lg:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent-400/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl"
          />

          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Ready to build your next skill?
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Start exploring LearnHub today
            </h2>
            <p className="mt-4 text-base text-indigo-100">
              Browse the sample course catalog, review the full-stack architecture, and follow our
              phased roadmap toward authentication, dashboards, quizzes, and AI tutoring.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/courses">
                <Button
                  size="lg"
                  className="bg-white text-brand-800 hover:bg-indigo-50 dark:bg-white dark:text-brand-900 dark:hover:bg-indigo-50"
                >
                  Explore Courses
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/about">
                <Button
                  size="lg"
                  variant="ghost"
                  className="border border-white/30 text-white hover:bg-white/10 dark:text-white dark:hover:bg-white/10"
                >
                  About the Architecture
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
