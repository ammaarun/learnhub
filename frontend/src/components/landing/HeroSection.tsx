import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  Flame,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const OPTIONS = [
  { id: 'a', label: 'extends', correct: true },
  { id: 'b', label: 'implements', correct: false },
  { id: 'c', label: 'inherits', correct: false },
];

export function HeroSection() {
  const [selected, setSelected] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'lesson' | 'ai'>('lesson');
  const chosenOption = OPTIONS.find((opt) => opt.id === selected);

  return (
    <section
      id="top"
      className="bg-grid-subtle relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-brand-50/40 to-slate-50 py-16 dark:border-slate-800/70 dark:from-slate-950 dark:via-brand-900/20 dark:to-slate-950 lg:py-24"
    >
      {/* Decorative soft orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-accent-400/15 blur-3xl dark:bg-accent-500/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-brand-400/20 blur-3xl dark:bg-brand-600/15"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6"
        >
          <Badge variant="brand" className="mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Ready Interactive Learning Platform
          </Badge>

          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
            Learn Smarter. <span className="text-gradient">Grow Faster.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            Master programming, English communication, web development, and digital skills through
            bite-sized interactive lessons, instant quizzes, daily streaks, and a future-ready AI
            tutor built on a production-grade full-stack architecture.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link to="/about#roadmap">
              <Button variant="primary" size="lg">
                Start Learning
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/courses">
              <Button variant="outline" size="lg">
                <Play className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                Explore Courses
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 dark:border-slate-800">
            <div>
              <p className="text-2xl font-extrabold text-brand-700 dark:text-brand-300">5</p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Sample learning paths
              </p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-accent-600 dark:text-accent-400">172</p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Planned lessons
              </p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-amber-500">18</p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Normalized DB tables
              </p>
            </div>
          </div>
        </motion.div>

        {/* Interactive product preview */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative lg:col-span-6"
        >
          {/* Floating streak chip */}
          <div className="absolute -top-4 right-4 z-10 hidden items-center gap-2 rounded-2xl border border-amber-200 bg-white px-3.5 py-2 shadow-soft dark:border-amber-500/30 dark:bg-slate-900 sm:flex">
            <Flame className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              7-Day Streak Preview
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-elevated dark:border-slate-800 dark:bg-slate-900">
            {/* Top window bar */}
            <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <div className="flex rounded-lg bg-slate-200/70 p-0.5 text-xs font-semibold dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('lesson')}
                  className={`rounded-md px-3 py-1 transition ${
                    activeTab === 'lesson'
                      ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Quick Check
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ai')}
                  className={`rounded-md px-3 py-1 transition ${
                    activeTab === 'ai'
                      ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  AI Tutor (Demo)
                </button>
              </div>
            </div>

            {activeTab === 'lesson' ? (
              <div className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <Badge variant="accent">Java Programming &middot; Interactive Preview</Badge>
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    +25 XP
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Which keyword enables class inheritance in Java?
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Try clicking an answer below to preview instant learning feedback.
                </p>

                <div className="mt-5 space-y-2.5">
                  {OPTIONS.map((option) => {
                    const isSelected = selected === option.id;
                    let styleClass =
                      'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-brand-300 hover:bg-brand-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-brand-500';
                    if (isSelected && option.correct) {
                      styleClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200';
                    } else if (isSelected && !option.correct) {
                      styleClass =
                        'border-rose-400 bg-rose-50 text-rose-900 dark:bg-rose-900/30 dark:text-rose-200';
                    }

                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelected(option.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${styleClass}`}
                      >
                        <code className="font-mono">{option.label}</code>
                        {isSelected &&
                          (option.correct ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <XCircle className="h-5 w-5 text-rose-500" />
                          ))}
                      </button>
                    );
                  })}
                </div>

                {chosenOption && (
                  <div
                    className={`mt-4 rounded-xl p-3.5 text-sm ${
                      chosenOption.correct
                        ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-900/25 dark:text-emerald-200'
                        : 'bg-amber-50 text-amber-900 dark:bg-amber-900/25 dark:text-amber-200'
                    }`}
                  >
                    {chosenOption.correct
                      ? 'Correct! Use `extends` for class inheritance in Java. In the full app, XP and progress are saved securely by the Spring Boot backend.'
                      : 'Not quite. In Java, `implements` is used for interfaces, while `extends` creates a subclass from a parent class.'}
                  </div>
                )}

                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>Module Progress</span>
                    <span>{chosenOption?.correct ? '80%' : '65%'}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500 transition-all duration-300"
                      style={{ width: chosenOption?.correct ? '80%' : '65%' }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <Badge variant="gold">
                    <Bot className="h-3.5 w-3.5" />
                    Demo Mode Preview
                  </Badge>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Not a live LLM response
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-2.5 text-white">
                    Explain Java inheritance in simple language.
                  </div>
                  <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <p className="font-semibold text-brand-700 dark:text-brand-300">
                      Sample Demo Tutor Response:
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Think of inheritance like a blueprint family: a general{' '}
                      <code className="rounded bg-slate-200 px-1 font-mono text-xs dark:bg-slate-700">
                        Vehicle
                      </code>{' '}
                      class defines common traits like speed and start(), and a specific{' '}
                      <code className="rounded bg-slate-200 px-1 font-mono text-xs dark:bg-slate-700">
                        Car
                      </code>{' '}
                      class <strong>extends</strong> it to reuse them and add its own features.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 rounded-xl border border-brand-200/70 bg-brand-50/60 px-3.5 py-2.5 text-xs text-brand-800 dark:border-brand-700/50 dark:bg-brand-900/30 dark:text-brand-200">
                  <Award className="h-4 w-4 shrink-0" />
                  Backed by modular <code className="font-mono">AiTutorService</code> interface ready
                  for a future Python FastAPI microservice.
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
