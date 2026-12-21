import { motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  Bot,
  Compass,
  Flame,
  Layers,
} from 'lucide-react';
import { Card } from '../ui/Card';

const FEATURES = [
  {
    icon: Layers,
    title: 'Interactive Learning',
    description:
      'Structured Course → Module → Lesson flows combining clear readings, quick checks, and hands-on practice.',
    iconClass: 'bg-brand-50 text-brand-600 dark:bg-brand-900/50 dark:text-brand-300',
  },
  {
    icon: Bot,
    title: 'AI Learning Assistant',
    description:
      'A modular AI tutor foundation with transparent demo mode today and plug-and-play Python FastAPI readiness tomorrow.',
    iconClass: 'bg-accent-50 text-accent-600 dark:bg-accent-700/20 dark:text-accent-300',
  },
  {
    icon: Flame,
    title: 'Gamified Education',
    description:
      'Server-verified XP points, daily learning goals, and streaks keep learners motivated without client-side cheating.',
    iconClass: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  },
  {
    icon: BarChart3,
    title: 'Progress Tracking',
    description:
      'Every completed lesson and quiz attempt persists in PostgreSQL so students can resume across any device.',
    iconClass: 'bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
  },
  {
    icon: Compass,
    title: 'Personalized Learning',
    description:
      'Difficulty filters, category paths, and course recommendations guide learners from beginner fundamentals to mastery.',
    iconClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300',
  },
  {
    icon: Award,
    title: 'Achievement System',
    description:
      'Unlock milestone badges for first lessons, passed quizzes, 7-day streaks, perfect scores, and course completions.',
    iconClass: 'bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300',
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
            Platform Features
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Everything learners need to stay engaged
          </h2>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-400">
            Designed like a modern EdTech SaaS product — clean, focused, and engineered for real
            persistence and future AI expansion.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
              >
                <Card className="h-full p-6 hover:-translate-y-1 hover:shadow-elevated">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.iconClass}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {feature.description}
                  </p>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
