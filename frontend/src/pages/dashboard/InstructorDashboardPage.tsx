import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Plus, Users } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { apiRequest } from '../../lib/api';
import { InstructorDashboardData } from '../../types/auth';
import { CategoryDto, CourseSummaryDto, DifficultyLevel } from '../../types/course';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function InstructorDashboardPage() {
  const { user, accessToken } = useAuth();
  const [data, setData] = useState<InstructorDashboardData | null>(null);
  const [courses, setCourses] = useState<CourseSummaryDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('BEGINNER');
  const [estimatedHours, setEstimatedHours] = useState(8);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [dash, list, cats] = await Promise.all([
        apiRequest<InstructorDashboardData>('/instructor/dashboard', {}, accessToken),
        apiRequest<CourseSummaryDto[]>('/instructor/courses', {}, accessToken),
        apiRequest<CategoryDto[]>('/public/categories'),
      ]);
      setData(dash);
      setCourses(list);
      setCategories(cats);
      if (cats.length > 0 && !categoryId) {
        setCategoryId(String(cats[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load instructor dashboard.');
    }
  }, [accessToken, categoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateCourse(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest<CourseSummaryDto>(
        '/instructor/courses',
        {
          method: 'POST',
          body: JSON.stringify({
            categoryId: Number(categoryId),
            title,
            description,
            difficulty,
            estimatedHours: Number(estimatedHours),
          }),
        },
        accessToken,
      );
      setTitle('');
      setDescription('');
      setShowCreate(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create course.');
    } finally {
      setSubmitting(false);
    }
  }

  async function togglePublish(course: CourseSummaryDto) {
    const nextStatus = course.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await apiRequest<CourseSummaryDto>(
        `/instructor/courses/${course.id}/status?status=${nextStatus}`,
        { method: 'PATCH' },
        accessToken,
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update course status.');
    }
  }

  const stats = data?.stats;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="accent">Instructor Dashboard</Badge>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Welcome, {data?.profile.fullName ?? user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage your courses, modules, and publishing status backed by PostgreSQL.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link to="/profile">
            <Button variant="outline" size="sm">Edit Profile</Button>
          </Link>
          <Button size="sm" onClick={() => setShowCreate((prev) => !prev)}>
            <Plus className="h-4 w-4" />
            New Course
          </Button>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <BookOpen className="h-4 w-4 text-brand-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.totalCourses ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Total Courses</p>
        </Card>
        <Card className="p-5">
          <CheckCircle2 className="h-4 w-4 text-accent-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.publishedCourses ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Published Courses</p>
        </Card>
        <Card className="p-5">
          <Users className="h-4 w-4 text-amber-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.totalEnrollments ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Total Enrollments</p>
        </Card>
        <Card className="p-5">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.completedEnrollments ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Completed Enrollments</p>
        </Card>
      </div>

      {showCreate && (
        <Card className="mt-8 p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create a New Course</h2>
          <form onSubmit={handleCreateCourse} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Course Title</label>
              <input
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Spring Boot REST APIs"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Description</label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what learners will build and master..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="BEGINNER">BEGINNER</option>
                  <option value="INTERMEDIATE">INTERMEDIATE</option>
                  <option value="ADVANCED">ADVANCED</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Hours</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Draft Course'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="mt-8 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Your Courses</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900">
              <tr>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Level</th>
                <th className="px-5 py-3">Content</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {courses.map((course) => (
                <tr key={course.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-white">{course.title}</p>
                    <p className="text-xs text-slate-500">{course.categoryName}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant="neutral">{course.difficulty}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                    {course.moduleCount} modules &middot; {course.lessonCount} lessons
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={course.status === 'PUBLISHED' ? 'accent' : 'gold'}>
                      {course.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex justify-end gap-2">
                      <Link to={`/instructor/courses/${course.id}/quizzes`}>
                        <Button variant="ghost" size="sm">Quizzes</Button>
                      </Link>
                      <Button variant="outline" size="sm" onClick={() => togglePublish(course)}>
                        {course.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {courses.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No courses yet. Click &ldquo;New Course&rdquo; to create your first course.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
