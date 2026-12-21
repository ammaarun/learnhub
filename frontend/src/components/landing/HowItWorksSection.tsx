import { BookOpenCheck, CheckSquare, Compass, Trophy } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    icon: Compass,
    title: 'Choose a learning path',
    description:
      'Pick a course matched to your goal and difficulty level — from English Communication to Java & Web Development.',
  },
  {
    number: '02',
    icon: BookOpenCheck,
    title: 'Complete interactive lessons',
    description:
      'Study concise, well-structured modules with inline examples, resources, and persistent completion tracking.',
  },
  {
    number: '03',
    icon: CheckSquare,
    title: 'Practice with quizzes',
    description:
      'Test understanding using multiple-choice, true/false, and fill-in-the-blank assessments with clear explanations.',
  },
  {
    number: '04',
    icon: Trophy,
    title: 'Track progress & earn badges',
    description:
      'Maintain daily learning streaks, accumulate XP points, and unlock milestone achievements as you grow.',
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
            How LearnHub Works
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Four steps to consistent skill growth
          </h2>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-extrabold text-brand-100 dark:text-brand-800">
                    {step.number}
                  </span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/50 dark:text-brand-300">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
