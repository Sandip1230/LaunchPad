import { useEffect, useState } from 'react';
import { BriefcaseBusiness, CircleUserRound, ShieldCheck, UserRound } from 'lucide-react';
import { LoaderCircle, Upload } from 'lucide-react';
import api from '../api/axios.js';
import ProjectTeam from '../components/ProjectTeam.jsx';
import DailyQuote from '../components/DailyQuote.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { photoUrl } from '../utils/photoUrl.js';

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'M';

export default function Dashboard() {
  const { user, activeProject, updateUser } = useAuth();
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoPreview, setPhotoPreview] = useState('');
  const name = user?.name?.trim() || 'Member';
  const firstName = name.split(/\s+/)[0];
  const designation = activeProject?.primaryDesignation && activeProject.primaryDesignation !== 'Unassigned'
    ? activeProject.primaryDesignation
    : 'Not assigned yet';
  const project = activeProject?.name || user?.currentProject?.trim();

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setPhotoError('Choose a JPEG, PNG, or WebP image smaller than 2 MB.');
      return;
    }

    setPhotoBusy(true);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoError('');
    try {
      const { data } = await api.post('/profile/photo', file, {
        headers: { 'Content-Type': file.type },
        transformRequest: [(body) => body],
      });
      if (typeof data.photo !== 'string' || !data.photo) {
        throw new Error('The server did not return the saved profile photo.');
      }
      updateUser({ photo: data.photo });
      setPhotoPreview('');
    } catch (error) {
      setPhotoPreview('');
      setPhotoError(error.response?.data?.message || error.message || 'Could not upload your photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <WorkspaceLayout>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-2xl font-semibold tracking-tight text-steel-100 sm:text-3xl">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-steel-300">
              Your team profile and current assignment, all in one place.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-steel-300/20 bg-steel-300/[0.06] px-3 py-1.5 text-xs text-steel-200">
            <CircleUserRound size={16} className="text-accent-300" aria-hidden="true" />
            Member workspace
          </div>
        </div>

        <DailyQuote user={{ ...user, post: activeProject?.primaryDesignation || user?.post }} />

        <section
          id="profile"
          aria-label="Member profile and assignment"
          className="metal-card scroll-mt-24 p-4 sm:p-5 lg:p-6"
        >
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
            <div className="flex min-w-0 items-start gap-3">
              {photoPreview || user?.photo ? (
                <img src={photoUrl(photoPreview || user.photo)} alt="" className="size-12 shrink-0 rounded-xl border border-accent-300/30 object-cover" />
              ) : (
                <div aria-hidden="true" className="accent-bg grid size-12 shrink-0 place-items-center rounded-xl border border-accent-200/50 text-base font-semibold text-white shadow-md">
                  {getInitials(name)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-steel-400">Your profile</p>
                <h2 className="mt-0.5 break-words font-display text-xl font-semibold text-steel-100 sm:text-2xl">
                  {name}
                </h2>
                <p className="mt-0.5 break-all text-xs text-steel-400">{user?.email}</p>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-accent-400/25 bg-accent-400/[0.08] px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-accent-200">
                  <UserRound size={14} aria-hidden="true" />
                  Member
                </span>
                <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-steel-300/20 px-3 text-xs font-medium text-steel-200 transition hover:border-accent-300/40 hover:text-accent-100">
                  {photoBusy ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Upload size={15} aria-hidden="true" />}
                  {photoBusy ? 'Uploading…' : 'Update photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadPhoto} disabled={photoBusy} />
                </label>
                {photoError && <p className="mt-2 text-xs leading-5 text-rose-200" role="alert">{photoError}</p>}
              </div>
            </div>

            <div className="grid gap-4 border-t border-steel-300/15 pt-4 sm:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-steel-400">
                  <ShieldCheck size={16} className="text-accent-300" aria-hidden="true" />
                  Designation
                </div>
                <p className="mt-1.5 text-base font-semibold text-steel-100">{designation}</p>
                {designation === 'Not assigned yet' && (
                  <p className="mt-1 text-xs leading-4 text-steel-400">
                    Your team admin can assign a role when your responsibilities are set.
                  </p>
                )}
              </div>

              <div className="border-t border-steel-300/15 pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <div className="flex items-center gap-2 text-xs font-medium text-steel-400">
                  <BriefcaseBusiness size={16} className="text-accent-300" aria-hidden="true" />
                  Current project
                </div>
                <p className="mt-1.5 text-base font-semibold text-steel-100">
                  {project || 'No project assigned'}
                </p>
                <p className="mt-1 text-xs leading-4 text-steel-400">
                  {project
                    ? 'Your current team project.'
                    : 'Your project will appear here once your team admin assigns one.'}
                </p>
              </div>
            </div>
          </div>

        </section>
        <ProjectTeam currentProject={project || ''} />
    </WorkspaceLayout>
  );
}
