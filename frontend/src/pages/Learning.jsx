import { useCallback, useEffect, useState } from 'react';
import { BookOpenCheck, Check, ChevronDown, GraduationCap, LoaderCircle, Plus, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const emptyLesson = { title: '', content: '' };
const errorMessage = (error) =>
  error.response?.data?.message || error.message || 'Could not complete the learning request.';

export default function Learning() {
  const { canManageProject, activeProjectId } = useAuth();
  const [courses, setCourses] = useState([]);
  const [draft, setDraft] = useState({ title: '', description: '', lessons: [{ ...emptyLesson }] });
  const [expandedCourse, setExpandedCourse] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyLesson, setBusyLesson] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadCourses = useCallback(async () => {
    try {
      const { data } = await api.get('/learning/courses', {
        headers: { 'X-Project-Id': activeProjectId },
      });
      if (!Array.isArray(data.courses)) throw new Error('The server returned an invalid course list.');
      setCourses(data.courses);
      setError('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const createCourse = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await api.post('/learning/courses', draft);
      if (!data.course?._id) throw new Error('The server did not return the saved course.');
      setCourses((current) => [{ ...data.course, progress: { completedCount: 0, lessonCount: data.course.lessons.length, completedLessonIds: [] } }, ...current]);
      setExpandedCourse(data.course._id);
      setDraft({ title: '', description: '', lessons: [{ ...emptyLesson }] });
      setNotice('Course published to this project.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const completeLesson = async (course, lesson) => {
    setBusyLesson(lesson._id);
    setError('');
    setNotice('');
    try {
      const { data } = await api.post(
        `/learning/courses/${course._id}/lessons/${lesson._id}/complete`
      );
      setCourses((current) => current.map((item) => item._id === course._id
        ? {
          ...item,
          progress: {
            ...item.progress,
            completedCount: data.completedLessonIds.length,
            completedLessonIds: data.completedLessonIds,
            completedAt: data.completedAt,
          },
        }
        : item));
      setNotice('Lesson marked complete.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyLesson('');
    }
  };

  const updateLesson = (index, field, value) => {
    setDraft((current) => ({
      ...current,
      lessons: current.lessons.map((lesson, lessonIndex) =>
        lessonIndex === index ? { ...lesson, [field]: value } : lesson
      ),
    }));
  };

  return (
    <WorkspaceLayout>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-semibold text-steel-100 sm:text-4xl">Learning center</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-steel-300">
          Learn together, track course progress, and earn a printable certificate when you finish.
        </p>
      </header>

      {(error || notice) && (
        <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${error ? 'border-rose-300/25 bg-rose-400/[0.08] text-rose-100' : 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-100'}`} role={error ? 'alert' : 'status'}>
          {error || notice}
          {error && <button type="button" className="ml-3 font-semibold underline underline-offset-4" onClick={() => { setLoading(true); loadCourses(); }}>Retry</button>}
        </div>
      )}

      {canManageProject && (
        <form onSubmit={createCourse} className="metal-card mb-6 space-y-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-steel-100">Create a course</h2>
              <p className="mt-1 text-sm text-steel-400">Add lessons for teammates in this project.</p>
            </div>
            <GraduationCap className="text-accent-300" size={21} aria-hidden="true" />
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-steel-200">Course title</span>
            <input required maxLength={160} className="input-metal" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-steel-200">Description</span>
            <textarea maxLength={1200} rows={2} className="input-metal resize-y" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </label>
          <div className="space-y-3">
            {draft.lessons.map((lesson, index) => (
              <fieldset key={index} className="rounded-xl border border-steel-300/15 p-4">
                <legend className="px-1 text-sm font-medium text-steel-200">Lesson {index + 1}</legend>
                <label className="block">
                  <span className="mb-1.5 block text-xs text-steel-400">Lesson title</span>
                  <input required maxLength={160} className="input-metal" value={lesson.title} onChange={(event) => updateLesson(index, 'title', event.target.value)} />
                </label>
                <label className="mt-3 block">
                  <span className="mb-1.5 block text-xs text-steel-400">Learning content</span>
                  <textarea required maxLength={12000} rows={4} className="input-metal resize-y" value={lesson.content} onChange={(event) => updateLesson(index, 'content', event.target.value)} />
                </label>
                {draft.lessons.length > 1 && (
                  <button type="button" className="mt-3 text-xs font-medium text-rose-200 underline underline-offset-4" onClick={() => setDraft((current) => ({ ...current, lessons: current.lessons.filter((_, lessonIndex) => lessonIndex !== index) }))}>
                    Remove lesson
                  </button>
                )}
              </fieldset>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" disabled={saving || draft.lessons.length >= 100} onClick={() => setDraft((current) => ({ ...current, lessons: [...current.lessons, { ...emptyLesson }] }))}>
              <Plus size={16} aria-hidden="true" /> Add lesson
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
              {saving ? 'Publishing…' : 'Publish course'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid min-h-48 place-items-center text-steel-300" role="status">
          <LoaderCircle size={22} className="animate-spin text-accent-300" /> Loading courses…
        </div>
      ) : courses.length === 0 ? (
        <div className="metal-card px-6 py-14 text-center">
          <BookOpenCheck size={28} className="mx-auto text-accent-300" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-semibold text-steel-100">No courses yet</h2>
          <p className="mt-2 text-sm text-steel-400">
            {canManageProject ? 'Create a course to share learning with your project.' : 'Your project lead will publish learning materials here.'}
          </p>
        </div>
      ) : (
        <section className="space-y-3" aria-label="Project courses">
          {courses.map((course) => {
            const expanded = expandedCourse === course._id;
            const completedIds = course.progress?.completedLessonIds || [];
            return (
              <article key={course._id} className="metal-card overflow-hidden">
                <button type="button" className="flex min-h-16 w-full items-center gap-3 p-4 text-left sm:p-5" aria-expanded={expanded} onClick={() => setExpandedCourse(expanded ? '' : course._id)}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-accent-300/20 bg-accent-400/[0.08] text-accent-200">
                    <BookOpenCheck size={18} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-steel-100">{course.title}</span>
                    <span className="mt-1 block text-xs text-steel-400">
                      {course.progress?.completedCount || 0} of {course.lessons.length} lessons complete
                    </span>
                  </span>
                  {course.progress?.completedAt && <span className="hidden text-xs font-semibold text-emerald-200 sm:inline">Completed</span>}
                  <ChevronDown className={`shrink-0 text-steel-400 transition-transform ${expanded ? 'rotate-180' : ''}`} size={18} aria-hidden="true" />
                </button>
                {expanded && (
                  <div className="border-t border-steel-300/15 px-4 py-4 sm:px-5">
                    {course.description && <p className="mb-4 text-sm leading-6 text-steel-300">{course.description}</p>}
                    <ol className="space-y-3">
                      {course.lessons.map((lesson, index) => {
                        const completed = completedIds.includes(lesson._id);
                        return (
                          <li key={lesson._id} className="rounded-xl border border-steel-300/15 p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h3 className="font-semibold text-steel-100">{index + 1}. {lesson.title}</h3>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-steel-300">{lesson.content}</p>
                              </div>
                              <button type="button" className={`btn ${completed ? 'btn-ghost' : 'btn-primary'} shrink-0`} disabled={completed || busyLesson === lesson._id} onClick={() => completeLesson(course, lesson)}>
                                {busyLesson === lesson._id ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
                                {completed ? 'Completed' : 'Mark complete'}
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                    {course.progress?.completedAt && (
                      <Link className="btn btn-ghost mt-4" to={`/learning/certificates/${course._id}`}>
                        <Printer size={16} aria-hidden="true" /> View / print certificate
                      </Link>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </WorkspaceLayout>
  );
}
