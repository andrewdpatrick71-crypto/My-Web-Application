import { Check, Cloud, LogOut, Monitor, Moon, RefreshCw, Sun, Trash2, User } from 'lucide-react';
import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { WRITING_LANGUAGES, WRITING_TONES } from '../data/toolsCatalog';
import { logoutUser } from '../lib/firebase';
import type { AIModelId, ContentLength, ContentTone } from '../types/writecraft';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  onOpenAuth: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onOpenAuth }) => {
  const {
    user,
    isOnline,
    isCloudReady,
    settings,
    updateSettings,
    documents,
    syncPendingToCloud,
    clearLocalWorkspace,
  } = useWorkspace();

  const [displayName, setDisplayName] = useState(settings.displayName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);

  const pendingSyncCount = documents.filter((d) => d.syncStatus === 'pending').length;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({ displayName: displayName.trim() || 'Writer' });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure writing defaults, theme, AI model, Windows desktop installation, and account
          storage.
        </p>
      </div>

      {/* Account Information */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={settings.displayName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-700 dark:text-indigo-300">
                <User className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {user ? settings.displayName : 'Local Workspace Mode'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user
                  ? `${user.email} · ${user.emailVerified ? 'Verified account' : 'Email verification pending'}`
                  : 'Sign in with Google or email to sync documents privately to Firestore.'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => logoutUser()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              Sign In / Create Account
            </button>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Workspace Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            {savedNotice && <Check className="w-4 h-4" />}
            <span>{savedNotice ? 'Saved' : 'Update Name'}</span>
          </button>
        </form>
      </section>

      {/* Writing & AI Preferences */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Writing Defaults &amp; AI Model
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Default Language
            </label>
            <select
              value={settings.defaultLanguage}
              onChange={(e) => updateSettings({ defaultLanguage: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {WRITING_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Default Tone of Voice
            </label>
            <select
              value={settings.defaultTone}
              onChange={(e) => updateSettings({ defaultTone: e.target.value as ContentTone })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {WRITING_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Default Content Length
            </label>
            <select
              value={settings.defaultLength}
              onChange={(e) =>
                updateSettings({ defaultLength: e.target.value as ContentLength })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="long">Long</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Gemini AI Model
            </label>
            <select
              value={settings.preferredModel}
              onChange={(e) =>
                updateSettings({ preferredModel: e.target.value as AIModelId })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Fast &amp; Balanced)</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Ultra Fast)</option>
              <option value="gemini-4-neon">Gemini 4 Neon (Deep Reasoning · Paid Key)</option>
            </select>
          </div>
        </div>

        {/* Theme Switch */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Appearance Theme
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between clean daylight and low-glare dark workspace modes.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                settings.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                settings.theme === 'dark'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </section>

      {/* Windows Desktop App & Offline Sync */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Monitor className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Windows Desktop App (PWA)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-xl">
                Install WriteCraft AI in Microsoft Edge or Google Chrome on Windows to run it in a
                dedicated standalone window with offline IndexedDB draft storage.
              </p>
            </div>
          </div>
          <PWAInstallButton variant="card" />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Cloud className="w-4 h-4 text-slate-400" />
            <span>
              {isOnline ? 'Connected' : 'Offline'} ·{' '}
              {isCloudReady
                ? `${pendingSyncCount} pending local change(s)`
                : 'Local IndexedDB drafts active'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isCloudReady && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={() => syncPendingToCloud()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync Now</span>
              </button>
            )}

            {!confirmClearLocal ? (
              <button
                type="button"
                onClick={() => setConfirmClearLocal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Local Cache</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await clearLocalWorkspace();
                    setConfirmClearLocal(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearLocal(false)}
                  className="px-2.5 py-1.5 text-xs text-slate-500"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
