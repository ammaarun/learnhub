import { Quote } from 'lucide-react';
import { SAMPLE_TESTIMONIALS } from '../../data/catalog';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export function TestimonialsSection() {
  return (
    <section className="border-t border-slate-200/70 bg-slate-100/60 py-20 dark:border-slate-800 dark:bg-slate-900/30 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="gold" className="mb-3">
            Sample / Demo Testimonials
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            How learners experience LearnHub
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            These illustrative quotes represent the target learner experience for this product
            demonstration.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <Card key={item.id} className="flex flex-col p-6">
              <Quote className="h-7 w-7 text-brand-300 dark:text-brand-700" />
              <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                &ldquo;{item.quote}&rdquo;
              </p>
              <div className="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white ${item.avatarBg}`}
                >
                  {item.initials}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.role} &middot; {item.course}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
