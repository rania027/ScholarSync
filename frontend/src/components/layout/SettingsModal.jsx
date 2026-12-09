import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';

export default function SettingsModal({ open, onClose }) {
  const { profile, user, isAdmin, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFullName(profile?.full_name || '');
      setFeedback('');
      setError('');
    }
  }, [open, profile]);

  if (!open) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (!trimmed) {
      setError('Full name cannot be empty.');
      return;
    }
    if (!supabase || !user) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({ full_name: trimmed })
        .eq('id', user.id);

      if (updateErr) throw new Error(updateErr.message);
      await refreshProfile();
      setFeedback('Profile updated.');
    } catch (err) {
      setError(err.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-xl">
        <header className="flex items-start justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
          <div>
            <h2 id="settings-title" className="font-title text-title-lg text-light-on-surface">
              Account Settings
            </h2>
            <p className="text-body-sm text-light-on-surface-variant mt-gutter-xs">
              Manage your ScholarSync profile details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <form onSubmit={handleSave} className="py-gutter-md flex flex-col gap-gutter-md">
          {error && (
            <div className="p-2.5 rounded bg-light-error-container text-light-on-error-container text-body-sm">
              {error}
            </div>
          )}
          {feedback && (
            <div className="p-2.5 rounded bg-success-container text-on-success-container text-body-sm">
              {feedback}
            </div>
          )}

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Full Name</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
            />
          </label>

          <div>
            <p className="font-label text-label-md text-light-on-surface">University Email</p>
            <p className="text-body-md text-light-on-surface-variant mt-0.5">
              {profile?.email || user?.email || '—'}
            </p>
          </div>

          <div>
            <p className="font-label text-label-md text-light-on-surface">Role</p>
            <p className="text-body-md text-light-on-surface-variant mt-0.5">
              {isAdmin ? 'Authorized Administrator' : 'Student'}
            </p>
          </div>

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-2 rounded text-light-on-surface-variant font-label text-label-lg hover:bg-light-surface-container-low"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
