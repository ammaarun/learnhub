import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Award, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CertificateDto } from '../../types/certificate';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function CertificatesListPage() {
  const { accessToken } = useAuth();
  const [certificates, setCertificates] = useState<CertificateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<CertificateDto[]>('/student/certificates', {}, accessToken)
      .then((list) => {
        if (active) setCertificates(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load certificates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/dashboard/student"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </Link>
      <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Badge variant="gold">Achievements</Badge>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            My Certificates
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Verified completion certificates issued by LearnHub.
          </p>
        </div>
        <Link to="/verify">
          <Button variant="outline" size="sm">Verify a Code</Button>
        </Link>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        </div>
      ) : certificates.length === 0 ? (
        <Card className="mt-8 p-10 text-center">
          <Award className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">No certificates yet</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Complete all lessons in a course to earn your official certificate.
          </p>
          <Link to="/courses" className="mt-5 inline-block">
            <Button size="sm">Explore Courses</Button>
          </Link>
        </Card>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {certificates.map((cert) => (
            <Card key={cert.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <Badge variant="accent">Verified</Badge>
                  <Award className="h-5 w-5 text-amber-500" />
                </div>
                <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  {cert.courseTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Awarded to <span className="font-semibold">{cert.recipientName}</span>
                </p>
                <p className="mt-2 font-mono text-xs text-slate-500">
                  Code: {cert.verificationCode}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Issued: {new Date(cert.issuedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/certificates/${cert.id}`}>
                  <Button size="sm">View &amp; Print</Button>
                </Link>
                <Link to={`/verify/${cert.verificationCode}`}>
                  <Button variant="outline" size="sm">
                    Verify Link
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
