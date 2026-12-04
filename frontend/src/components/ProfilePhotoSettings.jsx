import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import api from '../api/axios.js';
import LoadingPillars from './LoadingPillars.jsx';
import { photoUrl } from '../utils/photoUrl.js';

const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'M';

export default function ProfilePhotoSettings({ user, onPhotoUpdated, children }) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [failedImageUrl, setFailedImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const imageUrl = previewUrl || user?.photo || '';

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const uploadPhoto = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    setError('');
    setNotice('');
    if (!supportedTypes.has(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Choose a JPEG, PNG, or WebP image smaller than 2 MB.');
      return;
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    setPreviewUrl(nextPreviewUrl);
    setBusy(true);
    try {
      const { data } = await api.post('/profile/photo', file, {
        headers: { 'Content-Type': file.type },
        transformRequest: [(body) => body],
      });
      if (typeof data.photo !== 'string' || !data.photo) {
        throw new Error('The server did not return the saved profile photo.');
      }

      onPhotoUpdated(data.photo);
      setNotice('Profile photo updated.');
      setPreviewUrl('');
      setFailedImageUrl('');
    } catch (uploadError) {
      setPreviewUrl('');
      setError(
        uploadError.response?.data?.message ||
        uploadError.message ||
        'Could not upload your photo. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-w-0 items-start gap-3">
      {imageUrl && failedImageUrl !== imageUrl ? (
        <img
          key={imageUrl}
          src={photoUrl(imageUrl)}
          alt=""
          onError={() => setFailedImageUrl(imageUrl)}
          className="size-12 shrink-0 rounded-xl border border-accent-300/30 object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="accent-bg grid size-12 shrink-0 place-items-center rounded-xl border border-accent-200/50 text-base font-semibold text-white shadow-md"
        >
          {getInitials(user?.name)}
        </span>
      )}
      <div className="min-w-0">
        {children}
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-steel-300/20 px-3 text-xs font-medium text-steel-200 transition hover:border-accent-300/40 hover:text-accent-100 focus-within:outline-none focus-within:ring-2 focus-within:ring-accent-300/70">
          {busy
            ? <LoadingPillars size="sm" inline />
            : <Upload size={15} aria-hidden="true" />}
          {busy ? 'Saving photo…' : 'Update photo'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={uploadPhoto}
            disabled={busy}
          />
        </label>
        {notice && <p className="mt-2 text-xs text-emerald-200" role="status">{notice}</p>}
        {error && <p className="mt-2 max-w-xs text-xs leading-5 text-rose-200" role="alert">{error}</p>}
      </div>
    </div>
  );
}
