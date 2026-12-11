import React, { useState, useRef, useEffect } from 'react';
import { X, ExternalLink } from 'lucide-react';
import clsx from 'clsx';
import PropTypes from 'prop-types';

const HowToSetup = ({ isOpen, onClose }) => {
  const [hostname] = useState(window.location.hostname);
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef(null);
  const dialogRef = useRef(null);
  const backdropPressRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  useEffect(() => {
    return () => clearTimeout(timeoutRef.current);
  }, []);

  const handleCopy = async () => {
    if (!navigator.clipboard) {
      console.warn('Clipboard API not available.');
      return;
    }

    try {
      await navigator.clipboard.writeText(hostname);
      setCopied(true);

      clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Failed to copy to clipboard:', err);
    }
  };

  return (
          <dialog
            ref={dialogRef}
            aria-labelledby="howto-heading"
            onClose={() => { if (isOpen) onClose(); }}
            onPointerDown={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              backdropPressRef.current = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
            }}
            onPointerUp={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
              if (backdropPressRef.current && outside) onClose();
              backdropPressRef.current = false;
            }}
            className="setup-dialog fixed m-auto bg-zinc-900 border border-white/10 p-6 md:p-8 rounded-2xl max-w-lg w-[calc(100%-2rem)] max-h-[90dvh] overflow-y-auto shadow-2xl text-left"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 min-w-11 min-h-11 flex items-center justify-center text-gray-300 hover:text-white transition-colors"
              aria-label="Close"
              title="Close"
              type="button"
              autoFocus
            >
              <X size={24} aria-hidden="true" />
            </button>

            <h2 id="howto-heading" className="text-2xl font-bold mb-3 text-white pr-10">How to Connect Strava</h2>
            <p className="text-sm text-gray-300 mb-6">
              This site runs entirely in your browser with no backend server, so you connect using your own Strava API app. Single Player Mode (1 athlete) works immediately for your own account.
            </p>

            <div className="space-y-6 text-gray-200">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-white font-semibold">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-orange text-xs text-white font-bold">1</span>
                  <h3>Go to Strava API Settings</h3>
                </div>
                <p className="text-sm pl-8 text-gray-300">
                  Log in to Strava and open your API settings page. (Strava requires an active Strava subscription to register or manage an API app.)
                </p>
                <a
                  href="https://www.strava.com/settings/api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-8 inline-flex items-center gap-2 text-brand-orange hover:underline text-sm font-medium min-h-10"
                >
                  Open Strava API Settings <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-white font-semibold">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-orange text-xs text-white font-bold">2</span>
                  <h3>Create an Application</h3>
                </div>
                <div className="pl-8 text-sm space-y-2 text-gray-300">
                  <p>If you don&apos;t have one yet, create a new application with:</p>
                  <ul className="list-disc pl-4 space-y-1.5">
                    <li><strong>Application Name:</strong> Wrapped App (or similar — avoid using &quot;Strava&quot; in the name)</li>
                    <li><strong>Category:</strong> Visualizer</li>
                    <li>
                        <div className="flex flex-col gap-2 mt-2">
                            <strong>Authorization Callback Domain:</strong>
                            <div className="flex items-center gap-2 flex-wrap">
                                <div className="px-3 py-2 bg-black/50 rounded-lg font-mono text-sm text-brand-orange border border-white/10 select-all">
                                    {hostname}
                                </div>
                                <button
                                    onClick={handleCopy}
                                    className={clsx(
                                        "px-3.5 py-2 min-h-11 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors",
                                        copied ? "bg-green-500/20 text-green-300" : "bg-white/10 hover:bg-white/20 text-white"
                                    )}
                                    type="button"
                                    aria-label="Copy callback domain to clipboard"
                                >
                                    {copied ? "Copied!" : "Copy"}
                                </button>
                            </div>
                        </div>
                    </li>
                    <li><strong>App Icon:</strong> Upload any square image when prompted on the next screen.</li>
                  </ul>
                  <p className="text-xs text-gray-400 mt-2">
                    Enter only the domain name above (no <code className="text-gray-200">https://</code> or path). If you want to share your own app with up to 9 friends, you can also self-upgrade athlete capacity to 10 in Strava&apos;s API Settings Dashboard.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-white font-semibold">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-orange text-xs text-white font-bold">3</span>
                  <h3>Copy Credentials &amp; Connect</h3>
                </div>
                <p className="text-sm pl-8 text-gray-300">
                  Paste your numeric <strong>Client ID</strong> and <strong>Client Secret</strong> into the form on this page. Your Client Secret is removed from session storage as soon as Strava redirects back.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 text-center">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 min-h-11 bg-white/10 hover:bg-white/20 text-white rounded-full font-medium transition-colors"
              >
                Got it
              </button>
            </div>
          </dialog>
  );
};

HowToSetup.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default HowToSetup;
