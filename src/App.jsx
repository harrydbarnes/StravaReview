import React, { useState, useEffect, useRef, Suspense } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { generateMockActivities, analyzeData } from './utils/dataProcessor';
import { getAuthUrl, exchangeToken, fetchActivities, fetchAthlete } from './utils/stravaApi';
import { getCityFromCoords } from './utils/geocoder';
import { AlertCircle, HelpCircle } from 'lucide-react';

// Lazy load the StoryContainer which holds all the heavy slide logic and framer-motion dependencies
const StoryContainer = React.lazy(() => import('./components/StoryContainer'));
const HowToSetup = React.lazy(() => import('./components/HowToSetup'));

const STORAGE_KEY_CLIENT_ID = 'strava_client_id';
const STORAGE_KEY_CLIENT_SECRET = 'strava_client_secret';
const STORAGE_KEY_YEAR = 'strava_review_year';
const STORAGE_KEY_STATE = 'strava_oauth_state';
const STORAGE_KEY_LOCATION = 'strava_review_location';
const INITIAL_AUDIO_VOLUME = 0.5;

function App() {
  const reducedMotion = useReducedMotion();
  const currentYear = new Date().getFullYear();
  const [targetYear, setTargetYear] = useState(() => {
    const savedYear = Number(sessionStorage.getItem(STORAGE_KEY_YEAR));
    return savedYear >= 2009 && savedYear <= new Date().getFullYear() ? savedYear : new Date().getFullYear();
  });
  const [showLocation, setShowLocation] = useState(() => sessionStorage.getItem(STORAGE_KEY_LOCATION) === 'true');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [error, setError] = useState(null);
  const [started, setStarted] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  
  // Auth state
  const [clientId, setClientId] = useState(import.meta.env.VITE_STRAVA_CLIENT_ID || '');
  const [clientSecret, setClientSecret] = useState(import.meta.env.VITE_STRAVA_CLIENT_SECRET || '');
  const [needsCreds] = useState(!import.meta.env.VITE_STRAVA_CLIENT_ID);

  // Track screen size for animation
  const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' ? window.innerWidth >= 768 : false);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Audio ref for entry sound
  const entryAudioRef = useRef(null);
  const fadeIntervalRef = useRef(null);

  useEffect(() => {
    // Initialize entry audio
    entryAudioRef.current = new Audio(import.meta.env.BASE_URL + 'Entry.mp3');
    entryAudioRef.current.volume = INITIAL_AUDIO_VOLUME;

    return () => {
      if (entryAudioRef.current) {
        entryAudioRef.current.pause();
        entryAudioRef.current.src = '';
        entryAudioRef.current = null;
      }
      if (fadeIntervalRef.current) {
          clearInterval(fadeIntervalRef.current);
          fadeIntervalRef.current = null;
      }
    };
  }, []);

  const fadeOutEntrySound = () => {
    const audio = entryAudioRef.current;
    if (audio) {
        if (fadeIntervalRef.current) {
            clearInterval(fadeIntervalRef.current);
        }

        const fadeDuration = 1000; // 1 second
        const interval = 50; // Update every 50ms
        const steps = fadeDuration / interval;
        const volStep = audio.volume / steps;

        fadeIntervalRef.current = setInterval(() => {
            if (audio.volume > volStep) {
                audio.volume -= volStep;
            } else {
                audio.volume = 0;
                audio.pause();
                clearInterval(fadeIntervalRef.current);
                fadeIntervalRef.current = null;
            }
        }, interval);
    }
  };

  const playEntrySound = () => {
    if (entryAudioRef.current) {
        // Clear any existing fade out if we are restarting
        if (fadeIntervalRef.current) {
            clearInterval(fadeIntervalRef.current);
            fadeIntervalRef.current = null;
        }

        try {
            entryAudioRef.current.volume = INITIAL_AUDIO_VOLUME;
            entryAudioRef.current.currentTime = 0;
            entryAudioRef.current.play().catch(e => console.warn("Audio play failed", e));
        } catch(e) {
            console.warn("Audio error", e);
        }
    }
  };

  useEffect(() => {
    // Migrate credentials from localStorage to sessionStorage for a seamless user transition.
    const migrateItem = (key) => {
      const legacyValue = localStorage.getItem(key);
      if (legacyValue && !sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, legacyValue);
      }
      localStorage.removeItem(key);
    };
    migrateItem(STORAGE_KEY_CLIENT_ID);
    migrateItem(STORAGE_KEY_CLIENT_SECRET);

    const handleAuth = async () => {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const authError = params.get('error');
        
        // Retrieve creds from storage if we were redirecting back
        const storedClientId = sessionStorage.getItem(STORAGE_KEY_CLIENT_ID);
        const storedClientSecret = sessionStorage.getItem(STORAGE_KEY_CLIENT_SECRET);
        const expectedState = sessionStorage.getItem(STORAGE_KEY_STATE);
        const returnedState = params.get('state');

        if (authError || code) {
            window.history.replaceState({}, document.title, window.location.pathname);
        }
        if (authError) {
            setError('Strava authorisation was cancelled. Please try again when you are ready.');
            sessionStorage.removeItem(STORAGE_KEY_STATE);
            sessionStorage.removeItem(STORAGE_KEY_CLIENT_SECRET);
            return;
        }
        if (code && (!storedClientId || !storedClientSecret || !expectedState || returnedState !== expectedState)) {
            sessionStorage.removeItem(STORAGE_KEY_STATE);
            sessionStorage.removeItem(STORAGE_KEY_CLIENT_SECRET);
            setError('Your connection session expired or could not be verified. Please connect again.');
            return;
        }
        if (code && params.get('scope') && !params.get('scope').split(',').includes('activity:read_all')) {
            sessionStorage.removeItem(STORAGE_KEY_STATE);
            sessionStorage.removeItem(STORAGE_KEY_CLIENT_SECRET);
            setError('Activity access is needed to build your review. Please connect again and allow access.');
            return;
        }
        
        if (code && storedClientId && storedClientSecret) {
            sessionStorage.removeItem(STORAGE_KEY_STATE);
            sessionStorage.removeItem(STORAGE_KEY_CLIENT_SECRET);
            // Trigger entry sound immediately on valid auth redirection
            playEntrySound();

            setLoading(true);
            setLoadingStatus('Authenticating with Strava...');
            // Clear code from URL to clean up
            window.history.replaceState({}, document.title, window.location.pathname);

            try {
                const tokenData = await exchangeToken(storedClientId, storedClientSecret, code);
                
                // Fetch athlete profile
                setLoadingStatus('Fetching your profile...');
                const athlete = await fetchAthlete(tokenData.access_token);

                setLoadingStatus('Fetching your activities (this might take a moment)...');
                const activities = await fetchActivities(tokenData.access_token, targetYear);
                
                setLoadingStatus('Analysing your year...');
                const result = analyzeData(activities, targetYear);
                
                if (result) {
                    // Enrich with geocoded city if needed
                    if (showLocation && result.topLocation && result.topLocation.requiresGeocoding && result.topLocation.center) {
                        setLoadingStatus('Finding your playground...');
                        const cityName = await getCityFromCoords(result.topLocation.center[0], result.topLocation.center[1]);
                        if (cityName) {
                            result.topLocation.name = cityName;
                        }
                    }

                    // Add athlete profile to data
                    result.athlete = athlete;

                    setData(result);
                    fadeOutEntrySound();
                    setStarted(true); // Auto start if we have data from redirect
                } else {
                    setError(`No activities found for ${targetYear}. Go record some activities!`);
                }
            } catch (err) {
                console.error(err);
                setError(err.message === 'Rate limit exceeded. Please try again later.' || err.message.startsWith('Too many activities')
                    ? err.message : 'Failed to connect to Strava. Please check your credentials and try again.');
            } finally {
                fadeOutEntrySound();
                setLoading(false);
            }
        }
    };

    handleAuth();
  }, [targetYear, showLocation]);

  const handleConnect = () => {
      if (!clientId || !clientSecret) {
          setError("Please enter your Client ID and Client Secret.");
          return;
      }
      
      // Save to session storage for retrieval after redirect
      sessionStorage.setItem(STORAGE_KEY_CLIENT_ID, clientId);
      sessionStorage.setItem(STORAGE_KEY_CLIENT_SECRET, clientSecret);
      sessionStorage.setItem(STORAGE_KEY_YEAR, String(targetYear));
      sessionStorage.setItem(STORAGE_KEY_LOCATION, String(showLocation));
      const state = window.crypto.randomUUID();
      sessionStorage.setItem(STORAGE_KEY_STATE, state);
      
      // Use current URL without query/hash params as redirect URI to support subdirectories
      const redirectUri = `${window.location.origin}${window.location.pathname}`;
      window.location.href = getAuthUrl(clientId, redirectUri, state);
  };

  const handleDemo = async () => {
      // Start music immediately
      playEntrySound();

      setLoading(true);
      setLoadingStatus('Generating demo data...');

      try {
        await new Promise(r => setTimeout(r, 800));

        const mock = generateMockActivities(targetYear);
        // Ensure we analyze the same year we generated for
        const result = analyzeData(mock, targetYear);

        if (result) {
            // Enrich with geocoded city if needed
            if (showLocation && result.topLocation && result.topLocation.requiresGeocoding && result.topLocation.center) {
                setLoadingStatus('Finding your playground...');
                const cityName = await getCityFromCoords(result.topLocation.center[0], result.topLocation.center[1]);
                if (cityName) {
                    result.topLocation.name = cityName;
                }
            }

            // Mock athlete profile
            result.athlete = {
                username: 'Leroy Jenkins',
                firstname: 'Leroy',
                lastname: 'Jenkins',
                city: 'San Francisco',
                country: 'United States'
            };

            setData(result);
            fadeOutEntrySound();
            setStarted(true);
        } else {
            setError("Failed to generate demo data.");
        }
      } catch (err) {
        console.error("Error generating demo data:", err);
        setError("Failed to generate demo data. Please try again.");
      } finally {
        fadeOutEntrySound();
        setLoading(false);
      }
  };

  // Reuse the loading spinner for Suspense fallback
  const LoadingFallback = () => (
    <div role="status" className="h-full w-full bg-black flex flex-col items-center justify-center gap-4">
        <div className="w-8 h-8 border-4 border-brand-orange border-t-transparent rounded-full motion-safe:animate-spin" />
        <p className="text-white text-sm font-medium motion-safe:animate-pulse">Loading experience...</p>
    </div>
  );

  return (
    <div className="h-[100dvh] w-full bg-black overflow-y-auto overscroll-none text-white relative">
      {!started ? (
        <div className="w-full min-h-full flex flex-col items-center justify-center p-4 py-10 relative overflow-hidden">
            {/* Background accent */}
            <motion.div
                animate={reducedMotion ? { top: '-20%', left: isDesktop ? '60%' : '40%' } : {
                    // Rounded path (chamfered corners)
                    // Start Top-Right-ish -> Turn -> Right -> Turn -> Bottom -> Turn -> Left -> Turn -> Top
                    top:  ['-20%', '-20%', '0%',   '40%',  '60%',  '60%',  '40%',  '0%',   '-20%', '-20%'],
                    left: isDesktop
                        ? ['60%',  '80%',  '85%',  '85%',  '80%',  '0%',   '-20%', '-20%', '0%',   '60%']
                        : ['40%',  '50%',  '60%',  '60%',  '50%',  '0%',   '-20%', '-20%', '0%',   '40%'],
                }}
                transition={{
                    duration: 20,
                    repeat: Infinity,
                    ease: "linear"
                }}
                className="absolute w-[500px] h-[500px] bg-brand-orange/20 rounded-full blur-[128px] pointer-events-none"
            />

            <div className="z-10 w-full max-w-md flex flex-col items-center text-center">
            <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tighter">
                STRAVA <br/> <span className="text-brand-orange">WRAPPED</span>
            </h1>

            <p className="text-gray-400 mb-8 text-lg">
                See your {targetYear} {targetYear === currentYear ? 'year so far' : 'year in review'}. <br/> Connect your account to get started.
            </p>

            {error && (
                <div role="alert" className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm text-left">
                    <AlertCircle size={20} />
                    {error}
                </div>
            )}

            {loading ? (
                <div role="status" className="flex flex-col items-center gap-4">
                    <div className="w-8 h-8 border-4 border-brand-orange border-t-transparent rounded-full motion-safe:animate-spin" />
                    <p className="text-sm font-medium motion-safe:animate-pulse">{loadingStatus}</p>
                </div>
            ) : (
                <div className="w-full space-y-4">
                    <div className="text-left">
                        <label htmlFor="review-year" className="block text-xs uppercase font-bold text-gray-400 tracking-wider mb-2">Choose your year</label>
                        <select id="review-year" value={targetYear} onChange={(e) => setTargetYear(Number(e.target.value))} className="w-full bg-zinc-900 border border-white/20 rounded-xl px-4 py-3 text-white">
                            {Array.from({ length: currentYear - 2008 }, (_, i) => currentYear - i).map(year => <option key={year} value={year}>{year}{year === currentYear ? ' (so far)' : ''}</option>)}
                        </select>
                    </div>
                    {needsCreds && (
                        <div className="p-6 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm space-y-4 text-left">
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <label htmlFor="client-id" className="text-xs uppercase font-bold text-gray-500 tracking-wider">Client ID</label>
                                    <button
                                        type="button"
                                        onClick={() => setShowHowTo(true)}
                                        className="text-brand-orange text-xs font-bold hover:text-white transition-colors flex items-center gap-1"
                                        aria-haspopup="dialog"
                                        title="Get help with setup"
                                    >
                                        <HelpCircle size={14} /> Setup Help
                                    </button>
                                </div>
                                <input
                                    id="client-id"
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    required
                                    autoComplete="off"
                                    value={clientId}
                                    onChange={(e) => setClientId(e.target.value)}
                                    placeholder="e.g., 12345"
                                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:border-brand-orange transition-colors"
                                />
                            </div>
                            <div className="space-y-3">
                                <label htmlFor="client-secret" className="text-xs uppercase font-bold text-gray-500 tracking-wider">Client Secret</label>
                                <input
                                    id="client-secret"
                                    type="password"
                                    required
                                    autoComplete="off"
                                    value={clientSecret}
                                    onChange={(e) => setClientSecret(e.target.value)}
                                    placeholder="e.g., a1b2c3..."
                                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:border-brand-orange transition-colors"
                                />
                            </div>
                            <p className="text-xs text-gray-500">
                                Your credentials are stored locally and sent only to Strava.
                            </p>
                        </div>
                    )}

                    <label className="flex items-start gap-3 text-left text-xs text-gray-400">
                        <input type="checkbox" checked={showLocation} onChange={(e) => setShowLocation(e.target.checked)} className="mt-0.5 accent-brand-orange" />
                        <span>Name my most active area. This sends an approximate activity location to OpenStreetMap for a place name.</span>
                    </label>

                    <button
                        onClick={handleConnect}
                        className="w-full px-8 py-4 bg-brand-orange text-white text-xl font-bold rounded-xl hover:bg-brand-orange/90 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-brand-orange/20"
                    >
                        Connect with Strava
                    </button>

                    <button
                        onClick={handleDemo}
                        className="w-full px-4 py-2 text-sm text-gray-500 hover:text-white transition-colors"
                    >
                        Try Demo Mode
                    </button>
                </div>
            )}
            </div>
            <Suspense fallback={null}>
                <HowToSetup isOpen={showHowTo} onClose={() => setShowHowTo(false)} />
            </Suspense>
        </div>
      ) : (
        <Suspense fallback={<LoadingFallback />}>
            <StoryContainer
                data={data}
                onClose={() => setStarted(false)}
            />
        </Suspense>
      )}
    </div>
  );
}

export default App;
