import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { PublicCertificateDto } from '../../types/certificate';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function VerifyCertificatePage() {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(code ?? '');
  const [result, setResult] = useState<PublicCertificateDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verifyCode = useCallback(async (targetCode: string) => {
    const trimmed = targetCode.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await apiRequest<PublicCertificateDto>(
        `/public/certificates/${encodeURIComponent(trimmed)}`,
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No certificate found for this code.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (code) {
      setInputCode(code);
      verifyCode(code);
    }
  }, [code, verifyCode]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = inputCode.trim();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Verify Certificate
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Enter a LearnHub verification code to confirm an issued certificate.
        </p>
      </div>

      <Card className="mt-8 p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            required
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder="e.g., LH-ABCD-EFGH-IJKL"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <Button type="submit" disabled={loading}>
            <Search className="h-4 w-4" />
            {loading ? 'Checking...' : 'Verify'}
          </Button>
        </form>
      </Card>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <Card className="mt-6 border-emerald-200 bg-emerald-50/50 p-6 dark:border-emerald-700/50 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <Badge variant="accent">Valid Certificate</Badge>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Holder Name</dt>
              <dd className="text-lg font-bold text-slate-900 dark:text-white">{result.recipientName}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Course Title</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">{result.courseTitle}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Issue Date</dt>
              <dd className="font-medium text-slate-700 dark:text-slate-300">
                {new Date(result.issuedAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </dd>
            </div>
          </dl>
        </Card>
      )}
    </section>
  );
}
