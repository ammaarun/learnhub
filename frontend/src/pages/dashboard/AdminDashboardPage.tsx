import { useCallback, useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Search, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { apiRequest } from '../../lib/api';
import { AdminDashboardData, PagedUsersResponse, UserRole, UserSummary } from '../../types/auth';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

const ALL_ROLES: UserRole[] = ['STUDENT', 'INSTRUCTOR', 'ADMIN'];

export function AdminDashboardPage() {
  const { user: currentUser, accessToken } = useAuth();
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [usersPage, setUsersPage] = useState<PagedUsersResponse | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [statusLoadingId, setStatusLoadingId] = useState<string | null>(null);

  const [editingUser, setEditingUser] = useState<UserSummary | null>(null);
  const [draftRoles, setDraftRoles] = useState<UserRole[]>([]);
  const [savingRoles, setSavingRoles] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const payload = await apiRequest<AdminDashboardData>('/admin/dashboard', {}, accessToken);
      setDashboard(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin statistics.');
    }
  }, [accessToken]);

  const loadUsers = useCallback(async () => {
    try {
      const query = new URLSearchParams({ search, page: String(page), size: '10' });
      const payload = await apiRequest<PagedUsersResponse>(`/admin/users?${query}`, {}, accessToken);
      setUsersPage(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.');
    }
  }, [accessToken, page, search]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function toggleStatus(target: UserSummary) {
    setError(null);
    setStatusLoadingId(target.id);
    try {
      await apiRequest<UserSummary>(
        `/admin/users/${target.id}/status?active=${!target.active}`,
        { method: 'PATCH' },
        accessToken,
      );
      await loadUsers();
      await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user status.');
    } finally {
      setStatusLoadingId(null);
    }
  }

  function openRoleEditor(target: UserSummary) {
    setError(null);
    setEditingUser(target);
    setDraftRoles([...target.roles]);
  }

  function toggleDraftRole(role: UserRole) {
    if (editingUser && currentUser?.id === editingUser.id && role === 'ADMIN') {
      return; // Admins cannot remove their own ADMIN role.
    }
    setDraftRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function saveRoles() {
    if (!editingUser) return;
    if (draftRoles.length === 0) {
      setError('A user must have at least one role.');
      return;
    }
    const confirmed = window.confirm(
      `Update roles for ${editingUser.email} to [${draftRoles.join(', ')}]? Their existing sessions will be signed out.`,
    );
    if (!confirmed) return;

    setSavingRoles(true);
    setError(null);
    try {
      await apiRequest<UserSummary>(
        `/admin/users/${editingUser.id}/roles`,
        {
          method: 'PATCH',
          body: JSON.stringify({ roles: draftRoles }),
        },
        accessToken,
      );
      setEditingUser(null);
      await loadUsers();
      await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user roles.');
    } finally {
      setSavingRoles(false);
    }
  }

  const stats = dashboard?.stats;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <Badge variant="gold">
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin Dashboard
        </Badge>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Platform Administration
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Restricted to <code className="font-mono text-xs">ROLE_ADMIN</code>. Connected to live PostgreSQL data.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <Users className="h-4 w-4 text-brand-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.totalUsers ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">
            {stats ? `${stats.totalStudents} students · ${stats.totalInstructors} instructors` : 'Total Users'}
          </p>
        </Card>
        <Card className="p-5">
          <BookOpen className="h-4 w-4 text-accent-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.totalCourses ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Published: {stats?.publishedCourses ?? 0}</p>
        </Card>
        <Card className="p-5">
          <GraduationCap className="h-4 w-4 text-amber-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.totalEnrollments ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Total Enrollments</p>
        </Card>
        <Card className="p-5">
          <ShieldCheck className="h-4 w-4 text-indigo-500" />
          <p className="mt-3 text-3xl font-extrabold">{stats?.totalQuizAttempts ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Quiz Attempts</p>
        </Card>
      </div>

      {editingUser && (
        <Card className="mt-8 border-brand-200 p-6 dark:border-brand-700/60">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Edit Roles &mdash; {editingUser.fullName}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {editingUser.email} &middot; Changing roles revokes all active tokens for this user.
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            {ALL_ROLES.map((role) => {
              const checked = draftRoles.includes(role);
              const lockSelfAdmin = currentUser?.id === editingUser.id && role === 'ADMIN';
              return (
                <label
                  key={role}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold ${
                    lockSelfAdmin
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800'
                      : 'cursor-pointer border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={lockSelfAdmin || savingRoles}
                    onChange={() => toggleDraftRole(role)}
                  />
                  <span>{role}</span>
                </label>
              );
            })}
          </div>

          <div className="mt-5 flex gap-2.5">
            <Button onClick={saveRoles} disabled={savingRoles || draftRoles.length === 0} size="sm">
              {savingRoles ? 'Saving...' : 'Save Roles'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={savingRoles}
              onClick={() => setEditingUser(null)}
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <Card className="mt-8 overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-800 sm:flex-row sm:items-center">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">User Management</h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(0);
                setSearch(e.target.value);
              }}
              placeholder="Search name or email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Roles</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {usersPage?.items.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-white">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((r) => (
                        <Badge key={r} variant="brand" className="px-2 py-0.5 text-[11px]">
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={u.active ? 'accent' : 'neutral'}>
                      {u.active ? 'Active' : 'Disabled'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => openRoleEditor(u)}>
                        Edit Roles
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={statusLoadingId === u.id}
                        onClick={() => toggleStatus(u)}
                      >
                        {statusLoadingId === u.id
                          ? 'Updating...'
                          : u.active
                            ? 'Disable'
                            : 'Enable'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {usersPage && usersPage.items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {usersPage && usersPage.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs dark:border-slate-800">
            <span>
              Page {usersPage.page + 1} of {usersPage.totalPages} ({usersPage.totalElements} users)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= usersPage.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}
