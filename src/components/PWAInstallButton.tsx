import { Download, Monitor, X } from 'lucide-react';
import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'topbar' | 'card' }> = ({
  variant = 'topbar',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'card'
            ? 'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0'
        }
        title="Install WriteCraft AI as a standalone Windows/Desktop app"
      >
        <Download className="w-3.5 h-3.5" />
        <span>{isInstallable ? 'Install App' : 'Desktop App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Monitor className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3
                  id="pwa-guide-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Install WriteCraft AI on Your Device
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
                aria-label="Close installation guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">
                <li>Tap the <strong>Share</strong> icon in your Safari toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch WriteCraft AI in standalone mode.</li>
              </ol>
            ) : (
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <p>
                  WriteCraft AI is configured as a standalone Progressive Web App for Windows 10/11
                  (Microsoft Edge &amp; Google Chrome).
                </p>
                <ol className="space-y-1.5 list-decimal pl-5">
                  <li>
                    In <strong>Microsoft Edge</strong> or <strong>Google Chrome</strong>, look for
                    the <strong>Install app</strong> icon on the right side of the address bar.
                  </li>
                  <li>
                    Or open the browser menu (<strong>⋯</strong> / <strong>⋮</strong>) &rarr;{' '}
                    <strong>Apps</strong> &rarr; <strong>Install WriteCraft AI</strong>.
                  </li>
                  <li>
                    Once installed, WriteCraft AI runs in its own Windows window with offline draft
                    saving via IndexedDB.
                  </li>
                </ol>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
