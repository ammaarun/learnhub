import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Layers, Search } from 'lucide-react';
import { COURSE_CATEGORIES, DEMO_COURSES } from '../data/catalog';
import { apiRequest } from '../lib/api';
import { CourseSummaryDto, DifficultyLevel, PagedCoursesResponse } from '../types/course';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const DIFFICULTIES: Array<'ALL' | DifficultyLevel> = [
  'ALL',
  'BEGINNER',
  'INTERMEDIATE',
  'ADVANCED',
];

const CARD_GRADIENTS = [
  'from-brand-600 via-brand-500 to-accent-500',
  'from-slate-800 via-brand-700 to-brand-500',
  'from-accent-700 via-accent-600 to-brand-500',
  'from-brand-700 via-indigo-600 to-sky-500',
  'from-amber-500 via-orange-500 to-brand-600',
];

interface DisplayCourse {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: DifficultyLevel;
  durationHours: number;
  moduleCount: number;
  lessonCount: number;
  instructorName: string;
  gradient: string;
}

export function CoursesPage() {
  const [searchParams] = useSearchParams();
  const highlightedSlug = searchParams.get('highlight');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState<'ALL' | DifficultyLevel>('ALL');
  const [liveCourses, setLiveCourses] = useState<CourseSummaryDto[] | null>(null);
  const [isFallback, setIsFallback] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<PagedCoursesResponse>('/public/courses?size=50')
      .then((res) => {
        if (active) {
          setLiveCourses(res.items);
          setIsFallback(false);
        }
      })
      .catch(() => {
        if (active) {
          setLiveCourses(null);
          setIsFallback(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const allCourses: DisplayCourse[] = useMemo(() => {
    if (liveCourses && liveCourses.length > 0) {
      return liveCourses.map((c, idx) => ({
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        category: c.categoryName,
        difficulty: c.difficulty,
        durationHours: c.estimatedHours,
        moduleCount: c.moduleCount,
        lessonCount: c.lessonCount,
        instructorName: c.instructorName,
        gradient: CARD_GRADIENTS[idx % CARD_GRADIENTS.length],
      }));
    }
    return DEMO_COURSES.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      category: c.category,
      difficulty: c.difficulty,
      durationHours: c.durationHours,
      moduleCount: c.moduleCount,
      lessonCount: c.lessonCount,
      instructorName: c.instructorName,
      gradient: c.accentGradient,
    }));
  }, [liveCourses]);

  const categories = useMemo(
    () =>
      liveCourses && liveCourses.length > 0
        ? ['All', ...Array.from(new Set(allCourses.map((c) => c.category)))]
        : COURSE_CATEGORIES,
    [allCourses, liveCourses],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCourses.filter((course) => {
      const matchesCategory = category === 'All' || course.category === category;
      const matchesDifficulty = difficulty === 'ALL' || course.difficulty === difficulty;
      const matchesQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.description.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q);
      return matchesCategory && matchesDifficulty && matchesQuery;
    });
  }, [allCourses, query, category, difficulty]);

  return (
    <section className="py-14 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <Badge variant={isFallback ? 'gold' : 'accent'}>
            {isFallback ? 'Offline Sample Preview (Backend Not Running)' : 'Live Course Catalog'}
          </Badge>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Explore Learning Paths
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Search and filter published LearnHub courses. Open any course to inspect the syllabus,
            enroll, and track lesson completion.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses by title, topic, or category..."
              aria-label="Search courses"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  Category: {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'ALL' | DifficultyLevel)}
              aria-label="Filter by difficulty"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  Level: {level === 'ALL' ? 'All Levels' : level}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-5 text-sm font-medium text-slate-500 dark:text-slate-400">
          Showing {filtered.length} of {allCourses.length} courses
        </p>

        {filtered.length === 0 ? (
          <Card className="mt-6 p-12 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No courses match your filters.
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try clearing your search or choosing another category or level.
            </p>
          </Card>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => {
              const isHighlighted = highlightedSlug === course.slug;
              return (
                <Card
                  key={course.id}
                  className={`flex flex-col overflow-hidden ${
                    isHighlighted ? 'ring-2 ring-brand-500 shadow-glow' : ''
                  }`}
                >
                  <div
                    className={`flex h-36 flex-col justify-between bg-gradient-to-br p-5 text-white ${course.gradient}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                        {course.category}
                      </span>
                      <span className="rounded-full bg-slate-950/30 px-2.5 py-1 text-[11px] font-semibold uppercase">
                        {course.difficulty}
                      </span>
                    </div>
                    <h2 className="text-xl font-extrabold leading-tight">{course.title}</h2>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {course.description}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-200/80 pt-4 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-brand-500" />
                        {course.moduleCount} modules
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5 text-accent-500" />
                        {course.lessonCount} lessons
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-amber-500" />
                        {course.durationHours} hrs
                      </span>
                    </div>

                    <Link to={`/courses/${course.slug}`} className="mt-4">
                      <Button variant="outline" className="w-full" size="sm">
                        View Course &amp; Enroll
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
