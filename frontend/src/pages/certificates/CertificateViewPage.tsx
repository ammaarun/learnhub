import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Award, ExternalLink, Printer } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CertificateDto } from '../../types/certificate';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function CertificateViewPage() {
  const { certificateId } = useParams<{ certificateId: string }>();
  const { accessToken } = useAuth();
  const [cert, setCert] = useState<CertificateDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!certificateId) return;
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<CertificateDto>(`/student/certificates/${certificateId}`, {}, accessToken)
      .then((data) => {
        if (active) setCert(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load certificate.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, certificateId]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (error || !cert) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16">
        <Card className="p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">Certificate unavailable</h1>
          <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{error ?? 'Not found.'}</p>
          <Link to="/certificates" className="mt-5 inline-block">
            <Button variant="outline">Back to Certificates</Button>
          </Link>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/certificates"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Certificates
        </Link>
        <div className="flex gap-2">
          <Link to={`/verify/${cert.verificationCode}`}>
            <Button variant="outline" size="sm">
              Public Verify Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
        </div>
      </div>

      <div className="rounded-3xl border-4 border-brand-900/15 bg-white p-8 text-center shadow-xl dark:border-brand-500/30 dark:bg-slate-900 sm:p-14 print:border-2 print:border-slate-800 print:shadow-none">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
          <Award className="h-9 w-9" />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.25em] text-brand-600 dark:text-brand-400">
          LearnHub &middot; Certificate of Completion
        </p>
        <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">
          This certifies that
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          {cert.recipientName}
        </h1>
        <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
          has successfully completed the course
        </p>
        <h2 className="mt-2 text-2xl font-bold text-brand-700 dark:text-brand-300 sm:text-3xl">
          {cert.courseTitle}
        </h2>

        <div className="mt-12 grid gap-6 border-t border-slate-200 pt-8 text-sm dark:border-slate-800 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Issue Date</p>
            <p className="mt-1 font-semibold text-slate-900 dark:text-white">
              {new Date(cert.issuedAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Verification Code</p>
            <p className="mt-1 font-mono font-semibold text-slate-900 dark:text-white">
              {cert.verificationCode}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
