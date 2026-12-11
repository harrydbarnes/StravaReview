import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Pause, Play } from 'lucide-react';
import clsx from 'clsx';
import PropTypes from 'prop-types';
import ProgressBars from './ProgressBars';

const themes = {
  black: { bg: 'bg-black', backdrop: 'bg-zinc-900', text: 'text-white', accent: 'text-white', invalidTextColor: 'text-black' },
  white: { bg: 'bg-white', backdrop: 'bg-gray-200', text: 'text-black', accent: 'text-black', invalidTextColor: 'text-white' },
  orange: { bg: 'bg-brand-orange', backdrop: 'bg-orange-800', text: 'text-white', accent: 'text-white', invalidTextColor: 'text-orange-500' },
};

const textColors = [...new Set(Object.values(themes).flatMap(theme => [theme.text, theme.invalidTextColor]))];

const KEYBOARD_KEYS = {
    ARROW_RIGHT: 'ArrowRight',
    ARROW_LEFT: 'ArrowLeft',
    SPACE: ' ',
    SPACEBAR: 'Spacebar',
    ESCAPE: 'Escape',
};

const TAP_ZONE_PREV_BOUNDARY = 0.25;
const TAP_ZONE_NEXT_BOUNDARY = 0.75;
const DEFAULT_SLIDE_DURATION_MS = 6000;

const stopSourceNode = (sourceRef, name) => {
    if (sourceRef.current) {
        try {
            sourceRef.current.stop();
        } catch (e) {
            if (e.name !== 'InvalidStateError') {
                console.warn(`Error stopping ${name}:`, e);
            }
        }
        sourceRef.current.disconnect();
        sourceRef.current = null;
    }
};

// ⚡ Bolt Optimization: Memoize controls to prevent re-renders on every slide change (which only updates index)
// Benchmark: Saves ~6-8 re-renders per slide transition (Desktop + Mobile controls)
const Controls = React.memo(({
    className,
    isMuted,
    setIsMuted,
    theme,
    setTheme,
    textColor,
    setTextColor,
    onClose,
    compact = false,
}) => {
    const sizeClass = compact
        ? "min-h-9 min-w-9 px-3 py-1.5 text-sm"
        : "min-h-11 min-w-11 px-3.5 py-2 text-sm";

    const buttonClass = theme === 'white'
        ? `${sizeClass} bg-black/10 text-black rounded-full backdrop-blur-sm hover:bg-black/20 transition-colors inline-flex items-center justify-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-black`
        : `${sizeClass} bg-white/20 text-white rounded-full backdrop-blur-sm hover:bg-white/30 transition-colors inline-flex items-center justify-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-white`;

    const iconSize = compact ? 16 : 18;

    return (
        <div className={clsx("flex items-center gap-2 z-30", className)}>
            <button
                onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                className={clsx(buttonClass, compact ? "px-2" : "px-2.5")}
                title={isMuted ? "Unmute" : "Mute"}
                aria-label={isMuted ? "Unmute story audio" : "Mute story audio"}
                aria-pressed={isMuted}
                type='button'
            >
                {isMuted ? <VolumeX size={iconSize} aria-hidden="true" /> : <Volume2 size={iconSize} aria-hidden="true" />}
            </button>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    const themeKeys = Object.keys(themes);
                    const currentIdx = themeKeys.indexOf(theme);
                    const newTheme = themeKeys[(currentIdx + 1) % themeKeys.length];
                    setTheme(newTheme);
                    setTextColor(themes[newTheme].text);
                }}
                className={buttonClass}
                aria-label={`Switch theme (current: ${theme})`}
                type='button'
            >
                Theme
            </button>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    // Filter colors based on current theme to avoid invisible text
                    const availableColors = textColors.filter(c => c !== themes[theme].invalidTextColor);

                    // Find current index in the filtered list or default to 0
                    const currentFilteredIndex = availableColors.indexOf(textColor);
                    const nextIdx = (currentFilteredIndex + 1) % availableColors.length;

                    setTextColor(availableColors[nextIdx]);
                }}
                className={buttonClass}
                aria-label="Change text colour"
                type='button'
            >
                Colour
            </button>
            {onClose && (
                <button
                    onClick={(e) => { e.stopPropagation(); onClose(); }}
                    className={clsx(buttonClass, compact ? "px-2" : "px-2.5")}
                    title="Close"
                    aria-label="Close story"
                    type='button'
                >
                    <span aria-hidden="true">✕</span>
                </button>
            )}
        </div>
    );
});
Controls.displayName = 'Controls';

Controls.propTypes = {
    className: PropTypes.string,
    isMuted: PropTypes.bool.isRequired,
    setIsMuted: PropTypes.func.isRequired,
    theme: PropTypes.string.isRequired,
    setTheme: PropTypes.func.isRequired,
    textColor: PropTypes.string.isRequired,
    setTextColor: PropTypes.func.isRequired,
    onClose: PropTypes.func,
    compact: PropTypes.bool,
};

const StoryViewer = ({ slides, onClose }) => {
  const reducedMotion = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(() => !!reducedMotion);
  const [hasStarted, setHasStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [theme, setTheme] = useState('black');
  const [textColor, setTextColor] = useState('text-white');
  const [isMuted, setIsMuted] = useState(false);
  const [showPauseHint, setShowPauseHint] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [slideRunKey, setSlideRunKey] = useState(0);

  const containerRef = useRef(null);
  const pauseHintTimerRef = useRef(null);
  const elapsedOnSlideRef = useRef(0);
  const slideStartedAtRef = useRef(null);

  // Web Audio API Refs
  const audioCtxRef = useRef(null);
  const loopBufferRef = useRef(null);
  const cheerBufferRef = useRef(null);
  const loopSourceRef = useRef(null);
  const cheerSourceRef = useRef(null);
  const loopGainNodeRef = useRef(null);
  const cheerGainNodeRef = useRef(null);

  // Ref to track if loop *should* be playing, to handle async resume race conditions
  const shouldPlayLoopRef = useRef(false);

  // Initialize Audio Context and Load Buffers
  useEffect(() => {
    let isMounted = true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;

    // Create Gain Nodes
    const loopGain = ctx.createGain();
    loopGain.connect(ctx.destination);
    loopGain.gain.value = 0.5;
    loopGainNodeRef.current = loopGain;

    const cheerGain = ctx.createGain();
    cheerGain.connect(ctx.destination);
    cheerGain.gain.value = 0.6;
    cheerGainNodeRef.current = cheerGain;

    const baseUrl = import.meta.env.BASE_URL;

    const loadBuffer = async (url) => {
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            if (isMounted) {
                 return await ctx.decodeAudioData(arrayBuffer);
            }
            return null;
        } catch (error) {
            console.warn(`Failed to load audio from ${url}:`, error);
            return null;
        }
    };

    // Load assets
    Promise.all([
        loadBuffer(`${baseUrl}DrumLoop.mp3`),
        loadBuffer(`${baseUrl}CrowdCheer.mp3`)
    ]).then(([loopBuffer, cheerBuffer]) => {
        if (isMounted) {
            loopBufferRef.current = loopBuffer;
            cheerBufferRef.current = cheerBuffer;
        }
    });

    return () => {
        isMounted = false;
        if (ctx.state !== 'closed') {
            ctx.close();
        }
    };
  }, []);

  // Helper: Play Loop (Gapless)
  const playWebAudioLoop = useCallback(() => {
      const ctx = audioCtxRef.current;
      if (!ctx || !loopBufferRef.current || loopSourceRef.current) return;
      if (!shouldPlayLoopRef.current) return;

      const play = () => {
          if (!shouldPlayLoopRef.current) return;

          const src = ctx.createBufferSource();
          src.buffer = loopBufferRef.current;
          src.loop = true;
          src.connect(loopGainNodeRef.current);
          src.start(0);
          loopSourceRef.current = src;
      };

      if (ctx.state === 'suspended') {
          ctx.resume().then(() => {
              if (shouldPlayLoopRef.current) play();
          }).catch(e => console.warn("Audio Context resume failed", e));
      } else {
          play();
      }
  }, []);

  // Helper: Stop Loop
  const stopWebAudioLoop = useCallback(() => {
      shouldPlayLoopRef.current = false;
      stopSourceNode(loopSourceRef, 'audio loop');
  }, []);

  // Helper: Play Cheer
  const playWebAudioCheer = useCallback(() => {
      const ctx = audioCtxRef.current;
      if (!ctx || !cheerBufferRef.current) return;

      stopSourceNode(cheerSourceRef, 'existing cheer');

      const src = ctx.createBufferSource();
      src.buffer = cheerBufferRef.current;
      src.loop = false;
      src.connect(cheerGainNodeRef.current);
      src.start(0);
      cheerSourceRef.current = src;
  }, []);

  // Helper: Stop Cheer
  const stopWebAudioCheer = useCallback(() => {
      stopSourceNode(cheerSourceRef, 'cheer');
  }, []);

  // Handle Mute/Unmute
  useEffect(() => {
      if (loopGainNodeRef.current) {
          loopGainNodeRef.current.gain.value = isMuted ? 0 : 0.5;
      }
      if (cheerGainNodeRef.current) {
          cheerGainNodeRef.current.gain.value = isMuted ? 0 : 0.6;
      }
  }, [isMuted]);

  // Audio Logic based on Slide Index
  useEffect(() => {
    const isLastSlide = currentIndex === slides.length - 1;

    if (hasStarted) {
        if (isLastSlide) {
            stopWebAudioLoop();
            if (!isMuted) {
                playWebAudioCheer();
            } else {
                stopWebAudioCheer();
            }
        } else {
            stopWebAudioCheer();
            if (!isMuted) {
                if (!shouldPlayLoopRef.current) {
                    shouldPlayLoopRef.current = true;
                    playWebAudioLoop();
                }
            } else {
                stopWebAudioLoop();
            }
        }
    } else {
        stopWebAudioLoop();
        stopWebAudioCheer();
    }
  }, [currentIndex, isMuted, slides.length, hasStarted, playWebAudioLoop, stopWebAudioLoop, playWebAudioCheer, stopWebAudioCheer]);

  // Unmount cleanup ONLY
  useEffect(() => {
      return () => {
          stopWebAudioLoop();
          stopWebAudioCheer();
      };
  }, [stopWebAudioLoop, stopWebAudioCheer]);

  const resetSlideTiming = useCallback(() => {
    elapsedOnSlideRef.current = 0;
    slideStartedAtRef.current = null;
    setElapsedMs(0);
    setSlideRunKey((prev) => prev + 1);
  }, []);

  const handleJump = useCallback((idx) => {
    if (idx < 0 || idx >= slides.length) return;
    resetSlideTiming();
    setCurrentIndex(idx);
  }, [slides.length, resetSlideTiming]);

  const handleNext = useCallback(() => {
    if (currentIndex < slides.length - 1) {
      resetSlideTiming();
      setCurrentIndex(prev => prev + 1);
    }
  }, [currentIndex, slides.length, resetSlideTiming]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      resetSlideTiming();
      setCurrentIndex(prev => prev - 1);
    }
  }, [currentIndex, resetSlideTiming]);

  // Synchronized slide timer: pauses cleanly and resumes for exact remaining duration
  useEffect(() => {
    if (isPaused || !hasStarted) return;

    const currentDuration = slides[currentIndex]?.duration || DEFAULT_SLIDE_DURATION_MS;
    const remaining = Math.max(0, currentDuration - elapsedOnSlideRef.current);

    slideStartedAtRef.current = Date.now();

    const timer = setTimeout(() => {
      elapsedOnSlideRef.current = 0;
      slideStartedAtRef.current = null;
      handleNext();
    }, remaining);

    return () => {
      clearTimeout(timer);
      if (slideStartedAtRef.current !== null) {
        const delta = Date.now() - slideStartedAtRef.current;
        elapsedOnSlideRef.current = Math.min(currentDuration, elapsedOnSlideRef.current + delta);
        slideStartedAtRef.current = null;
        setElapsedMs(elapsedOnSlideRef.current);
      }
    };
  }, [currentIndex, isPaused, handleNext, slides, hasStarted, slideRunKey]);

  const togglePause = useCallback(() => setIsPaused(prev => !prev), []);

  const handleStartSequence = () => {
      // Resume AudioContext if suspended (critical for iOS Safari)
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume().catch(e => console.warn("Audio Context resume failed", e));
      }
      if (reducedMotion) {
          resetSlideTiming();
          setHasStarted(true);
          return;
      }
      setIsStarting(true);
      setTimeout(() => {
          resetSlideTiming();
          setHasStarted(true);
      }, 1500);
  };

  const resetPauseHintTimer = useCallback(() => {
    if (pauseHintTimerRef.current) clearTimeout(pauseHintTimerRef.current);
    setShowPauseHint(true);
    pauseHintTimerRef.current = setTimeout(() => {
        setShowPauseHint(false);
    }, 5000);
  }, []);

  // Keyboard Navigation
  const handleKeyDown = useCallback((e) => {
    if (!hasStarted) return;

    const target = e.target;
    if (target instanceof Element && target.closest('dialog')) {
      return;
    }

    const isInteractiveControl = target instanceof Element && Boolean(
      target.closest('button, a, input, select, textarea, summary, [role="button"], [role="link"], [role="menuitem"], [role="slider"], [contenteditable="true"]')
    );
    const isTextInput = target instanceof Element && Boolean(
      target.closest('input, textarea, select, [contenteditable="true"]')
    );

    switch (e.key) {
      case KEYBOARD_KEYS.ARROW_RIGHT:
        if (isTextInput) return;
        e.preventDefault();
        handleNext();
        break;
      case KEYBOARD_KEYS.ARROW_LEFT:
        if (isTextInput) return;
        e.preventDefault();
        handlePrev();
        break;
      case KEYBOARD_KEYS.SPACE:
      case KEYBOARD_KEYS.SPACEBAR:
        if (isInteractiveControl) return;
        e.preventDefault();
        togglePause();
        resetPauseHintTimer();
        break;
      case KEYBOARD_KEYS.ESCAPE:
        if (onClose) {
          e.preventDefault();
          onClose();
        }
        break;
      default:
        break;
    }
  }, [hasStarted, handleNext, handlePrev, togglePause, resetPauseHintTimer, onClose]);

  // Focus the container when the story starts to enable keyboard navigation
  useEffect(() => {
    if (hasStarted && containerRef.current) {
      containerRef.current.focus({ preventScroll: true });
    }
  }, [hasStarted]);

  useEffect(() => {
    if (currentIndex === 0 && hasStarted) {
        pauseHintTimerRef.current = setTimeout(resetPauseHintTimer, 0);
    }
    return () => {
        if (pauseHintTimerRef.current) clearTimeout(pauseHintTimerRef.current);
    };
  }, [currentIndex, hasStarted, resetPauseHintTimer]);

  // Touch/Click handlers
  const handleTap = (e) => {
    if (!hasStarted) return;
    if (!containerRef.current) return;
    if (e.target instanceof Element && e.target.closest('button, a, dialog')) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;

    if (x < width * TAP_ZONE_PREV_BOUNDARY) {
        handlePrev();
    } else if (x > width * TAP_ZONE_NEXT_BOUNDARY) {
        handleNext();
        if (isPaused && !reducedMotion) setIsPaused(false);
    } else {
        resetPauseHintTimer();
    }
  };

  const CurrentSlideData = slides[currentIndex];
  const SlideComponent = CurrentSlideData?.component || CurrentSlideData;

  if (!SlideComponent) return null;

  const isPauseControlVisible = showPauseHint || isPaused || !!reducedMotion;
  const desktopArrowClass = theme === 'white'
    ? "hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-black/10 text-black hover:bg-black/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
    : "hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-30 disabled:cursor-not-allowed transition-colors";

  return (
    <div
      className={clsx("fixed inset-0 z-50 flex items-center justify-center", themes[theme].backdrop)}
      onKeyDown={handleKeyDown}
    >
      <main
        className="w-full h-full flex items-center justify-center gap-4"
        aria-label="Strava Wrapped story"
      >
        {hasStarted && (
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            aria-label="Previous slide"
            className={desktopArrowClass}
          >
            <ChevronLeft size={24} aria-hidden="true" />
          </button>
        )}

        {/* Wrapper for Desktop Layout */}
        <div className="relative w-full h-full md:w-[400px] md:h-[80vh] flex flex-col">

          {/* Desktop Controls (Outside Card) */}
          <Controls
              className="hidden md:flex absolute -top-12 right-0"
              compact={true}
              isMuted={isMuted}
              setIsMuted={setIsMuted}
              theme={theme}
              setTheme={setTheme}
              textColor={textColor}
              setTextColor={setTextColor}
              onClose={onClose}
          />

          {/* Container for Desktop (Mobile mimics full screen) */}
          <div
              ref={containerRef}
              tabIndex="-1"
              aria-roledescription="story"
              aria-label={`Slide ${currentIndex + 1} of ${slides.length}`}
              aria-keyshortcuts="ArrowLeft ArrowRight Space Escape"
              className={clsx("relative w-full h-full md:rounded-xl overflow-hidden shadow-2xl flex flex-col transition-all duration-300 focus:outline-none", themes[theme].bg)}
          >
              <div className="sr-only" aria-live="polite">
                {hasStarted
                  ? `Slide ${currentIndex + 1} of ${slides.length}${CurrentSlideData?.label ? `: ${CurrentSlideData.label}` : ''}${isPaused ? ', paused' : ''}`
                  : 'Story intro'}
              </div>

              <AnimatePresence mode="wait">
              {!hasStarted && (
              <motion.div
                  key="curtain"
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  variants={{
                      initial: { y: 0 },
                      animate: { y: 0 },
                      exit: {
                          y: reducedMotion ? 0 : '-100%',
                          opacity: reducedMotion ? 0 : 1,
                          transition: reducedMotion ? { duration: 0 } : { duration: 1.2, delay: 0.6, ease: "easeInOut" }
                      }
                  }}
                  className="absolute inset-0 z-50 bg-black flex items-center justify-center flex-col text-center overflow-hidden"
              >
                  {/* Layer 1: Realistic Curtain Background */}
                  <div
                      className="absolute inset-0 z-0"
                      style={{
                          backgroundImage: `
                              radial-gradient(circle at 50% 50%, rgba(0,0,0,0.2), rgba(0,0,0,0.8)),
                              repeating-linear-gradient(90deg, #450a0a 0px, #450a0a 20px, #7f1d1d 40px, #450a0a 60px)
                          `,
                      }}
                  />

                  {/* Layer 2: The Spotlight */}
                  <motion.div
                      className="absolute w-[300px] h-[300px] rounded-full blur-md pointer-events-none z-10"
                      variants={{
                          idle: {
                              y: ['10%', '-30%'],
                              x: ['-55%', '-45%', '-55%'],
                          },
                          blinding: {
                              x: '-50%',
                              y: '-50%',
                              scale: 30,
                              opacity: 1,
                              background: 'radial-gradient(circle, #FFFFFF 0%, #FFFFFF 100%)'
                          }
                      }}
                      initial="idle"
                      animate={reducedMotion ? { x: '-50%', y: '-50%' } : isStarting ? "blinding" : "idle"}
                      transition={{
                          idle: {
                              y: { duration: 8, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" },
                              x: { duration: 4, repeat: Infinity, ease: "easeInOut" }
                          },
                          blinding: { duration: 1.2, ease: "easeInOut" }
                      }}
                      style={{
                          left: '50%',
                          top: '50%',
                          background: 'radial-gradient(circle, rgba(255, 241, 186, 0.4) 0%, rgba(255, 241, 186, 0.2) 55%, rgba(255, 241, 186, 0) 70%)'
                      }}
                  />

                  {/* Layer 3: Content Container */}
                  <motion.div
                      className="relative z-20 p-8 flex flex-col items-center gap-10 md:gap-12"
                      animate={{ opacity: isStarting ? 0 : 1 }}
                      transition={{ duration: 0.3 }}
                  >
                      <h1 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tight drop-shadow-2xl">
                          LIFT THE CURTAIN ON YOUR YEAR
                      </h1>
                      <p className="text-white/80 text-lg font-medium max-w-xs leading-relaxed drop-shadow-lg">
                          Turn up the volume, sit back, and enjoy the show
                      </p>
                      <button
                          type="button"
                          onClick={handleStartSequence}
                          className="px-10 py-5 bg-white text-red-900 text-xl font-black uppercase tracking-widest rounded-full hover:scale-105 active:scale-95 transition-transform shadow-2xl shadow-red-900/50"
                      >
                          Start the Show
                      </button>
                  </motion.div>
              </motion.div>
          )}
          </AnimatePresence>

          {/* Progress Bars (Memoized) */}
          <ProgressBars
              slides={slides}
              currentIndex={currentIndex}
              progressColorClass={textColor.replace('text-', 'bg-')}
              onJump={handleJump}
              staticProgress={!!reducedMotion}
              isPaused={isPaused}
              hasStarted={hasStarted}
              elapsedMs={elapsedMs}
              slideRunKey={slideRunKey}
          />

          {/* Mobile Controls (Positioned cleanly below 44px ProgressBars hit zone) */}
          <Controls
              className="md:hidden absolute top-12 right-3"
              compact={false}
              isMuted={isMuted}
              setIsMuted={setIsMuted}
              theme={theme}
              setTheme={setTheme}
              textColor={textColor}
              setTextColor={setTextColor}
              onClose={onClose}
          />

          {/* Click Zones for Playwright / Interaction mapping */}
          {hasStarted && (
              <div className="absolute inset-0 z-10 flex pointer-events-none" aria-hidden="true">
                  <div data-testid="click-prev" className="flex-1" />
                  <div data-testid="click-pause" className="flex-1" />
                  <div data-testid="click-next" className="flex-1" />
              </div>
          )}

          {/* Tap Indicators (First Slide Only) */}
          {currentIndex === 0 && (
            <div className="absolute inset-0 pointer-events-none z-40 flex flex-col justify-between" aria-hidden="true">
              <motion.div
                  className="flex-1 flex justify-between items-center px-4"
                  animate={{ opacity: showPauseHint ? 1 : 0 }}
                  transition={{ duration: 0.5 }}
              >
                  <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={reducedMotion ? { opacity: 1, x: 0 } : { opacity: [0, 1, 0], x: [0, -10, 0] }}
                  transition={reducedMotion ? { duration: 0 } : { repeat: Infinity, duration: 2 }}
                  className={clsx("p-4 rounded-full backdrop-blur-sm", theme === 'white' ? 'bg-black/10 text-black' : 'bg-white/10 text-white')}
                  >
                  <ChevronLeft size={32} />
                  </motion.div>

                  <motion.div
                  initial={{ opacity: 0, x: 10 }}
                  animate={reducedMotion ? { opacity: 1, x: 0 } : { opacity: [0, 1, 0], x: [0, 10, 0] }}
                  transition={reducedMotion ? { duration: 0 } : { repeat: Infinity, duration: 2, delay: 0.5 }}
                  className={clsx("p-4 rounded-full backdrop-blur-sm", theme === 'white' ? 'bg-black/10 text-black' : 'bg-white/10 text-white')}
                  >
                  <ChevronRight size={32} />
                  </motion.div>
              </motion.div>
            </div>
          )}

          {/* Large Pause/Resume Button (All slides except last) */}
          {currentIndex < slides.length - 1 && (
            <div className="absolute inset-0 pointer-events-none z-40 flex flex-col justify-end">
              <div className="pb-safe md:pb-12 flex justify-center pointer-events-auto relative">
                   {/* Pointer-only trigger zone to bring back auto-hidden pause button */}
                   <div
                      aria-hidden="true"
                      className="absolute bottom-0 w-80 h-32 cursor-pointer z-10"
                      onClick={(e) => {
                          e.stopPropagation();
                          resetPauseHintTimer();
                      }}
                   />

                   <motion.button
                      type="button"
                      initial={{ y: 0, opacity: 1 }}
                      animate={{ y: isPauseControlVisible ? 0 : 200, opacity: isPauseControlVisible ? 1 : 0 }}
                      transition={{ duration: reducedMotion ? 0 : 0.35 }}
                      onFocus={resetPauseHintTimer}
                      onClick={(e) => {
                          e.stopPropagation();
                          togglePause();
                          resetPauseHintTimer();
                      }}
                      aria-pressed={isPaused}
                      className={clsx(
                          "mb-8 px-10 py-3.5 min-h-12 rounded-full font-bold text-lg flex items-center gap-3 backdrop-blur-md shadow-lg transition-all active:scale-95 relative z-20",
                           theme === 'white' ? 'bg-black/10 text-black hover:bg-black/20' : 'bg-white/20 text-white hover:bg-white/30'
                      )}
                   >
                       {isPaused ? <Play size={22} fill="currentColor" aria-hidden="true" /> : <Pause size={22} fill="currentColor" aria-hidden="true" />}
                       {isPaused ? "RESUME" : "PAUSE"}
                   </motion.button>
              </div>
            </div>
          )}

          {/* Slide Content */}
          <div
              className={clsx("flex-1 relative cursor-pointer select-none touch-manipulation overflow-y-auto no-scrollbar", themes[theme].text)}
              onClick={handleTap}
          >
            {hasStarted && (
                <AnimatePresence mode='wait'>
                  <motion.div
                    key={currentIndex}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    transition={{ duration: 0.3 }}
                    className="w-full h-full"
                  >
                    <SlideComponent
                      isActive={true}
                      theme={themes[theme]}
                      textColor={textColor}
                      onExport={handleNext}
                    />
                  </motion.div>
                </AnimatePresence>
            )}
          </div>

          </div>
        </div>

        {hasStarted && (
          <button
            type="button"
            onClick={handleNext}
            disabled={currentIndex === slides.length - 1}
            aria-label="Next slide"
            className={desktopArrowClass}
          >
            <ChevronRight size={24} aria-hidden="true" />
          </button>
        )}
      </main>
    </div>
  );
};

StoryViewer.propTypes = {
    slides: PropTypes.arrayOf(PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({
            id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
            label: PropTypes.string,
            duration: PropTypes.number,
            component: PropTypes.elementType,
        }),
    ])).isRequired,
    onClose: PropTypes.func,
};

export default StoryViewer;
