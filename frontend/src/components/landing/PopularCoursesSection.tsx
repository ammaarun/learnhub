import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { DEMO_COURSES } from '../../data/catalog';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function PopularCoursesSection() {
  return (
    <section
      id="courses"
      className="border-y border-slate-200/70 bg-white py-20 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Popular Courses (Sample Catalog)
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Explore practical, career-ready learning paths
            </h2>
          </div>
          <Link to="/courses">
            <Button variant="outline">
              View All Courses
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO_COURSES.map((course) => (
            <Card key={course.id} className="flex flex-col overflow-hidden hover:-translate-y-1 hover:shadow-elevated">
              <div
                className={`relative flex h-36 flex-col justify-between bg-gradient-to-br p-5 text-white ${course.accentGradient}`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                    {course.category}
                  </span>
                  <span className="rounded-full bg-slate-950/30 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
                    {course.difficulty}
                  </span>
                </div>
                <p className="text-xs font-medium text-white/85">{course.instructorName}</p>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{course.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {course.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {course.tags.map((tag) => (
                    <Badge key={tag} variant="neutral" className="px-2.5 py-0.5 text-[11px]">
                      {tag}
                    </Badge>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200/80 pt-4 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-brand-500" />
                    {course.durationHours} hrs
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-accent-500" />
                    {course.lessonCount} lessons
                  </span>
                  <Link
                    to={`/courses?highlight=${course.slug}`}
                    className="font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400"
                  >
                    Details &rarr;
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
