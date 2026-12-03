import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoaderCircle, Printer } from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function CourseCertificate() {
  const { courseId } = useParams();
  const { activeProjectId } = useAuth();
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/learning/courses/${courseId}/certificate`, {
        headers: { 'X-Project-Id': activeProjectId },
      });
      setCertificate(data.certificate);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not load certificate.');
    }
  }, [activeProjectId, courseId]);

  useEffect(() => { load(); }, [load]);

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center px-5 text-center">
        <div>
          <p role="alert" className="text-rose-200">{error}</p>
          <Link to="/learning" className="btn btn-ghost mt-5">Back to learning center</Link>
        </div>
      </main>
    );
  }
  if (!certificate) {
    return <main className="grid min-h-screen place-items-center text-steel-300" role="status"><LoaderCircle className="animate-spin text-accent-300" /> Loading certificate…</main>;
  }

  return (
    <main className="grid min-h-screen place-items-center bg-graphite-950 p-5 print:bg-white print:p-0">
      <article className="w-full max-w-4xl border-4 border-accent-300/50 bg-graphite-900 px-6 py-12 text-center shadow-2xl sm:px-16 sm:py-20 print:border-amber-700 print:bg-white print:text-slate-900 print:shadow-none">
        <img src="/favicon.svg" alt="" className="mx-auto size-14" />
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.25em] text-accent-200 print:text-amber-800">Certificate of completion</p>
        <h1 className="mt-5 font-display text-4xl font-semibold text-steel-100 sm:text-5xl print:text-slate-900">Awarded to</h1>
        <p className="mt-6 break-words font-display text-3xl text-accent-200 sm:text-4xl print:text-amber-800">{certificate.learner}</p>
        <p className="mx-auto mt-6 max-w-2xl leading-7 text-steel-300 print:text-slate-700">
          for completing <strong className="text-steel-100 print:text-slate-900">{certificate.course}</strong> in the <strong className="text-steel-100 print:text-slate-900">{certificate.project}</strong> learning center.
        </p>
        <p className="mt-10 text-sm text-steel-400 print:text-slate-600">
          Completed {new Date(certificate.completedAt).toLocaleDateString()} · Certificate {certificate.id}
        </p>
        <button type="button" className="btn btn-primary mt-8 print:hidden" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" /> Print or save as PDF
        </button>
        <Link to="/learning" className="mt-4 inline-block text-sm text-steel-300 underline underline-offset-4 hover:text-accent-200 print:hidden">
          Back to learning center
        </Link>
      </article>
    </main>
  );
}
