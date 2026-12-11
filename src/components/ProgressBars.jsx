import React, { memo, useEffect, useRef } from 'react';
import clsx from 'clsx';
import PropTypes from 'prop-types';

const DEFAULT_SLIDE_DURATION_MS = 6000;

const ProgressBars = memo(({
    slides,
    currentIndex,
    progressColorClass,
    onJump,
    staticProgress = false,
    isPaused = false,
    hasStarted = true,
    elapsedMs = 0,
    slideRunKey = 0,
}) => {
    const activeBarRef = useRef(null);

    useEffect(() => {
        const barEl = activeBarRef.current;
        if (!barEl) return;

        const currentSlide = slides[currentIndex];
        const duration = currentSlide?.duration || DEFAULT_SLIDE_DURATION_MS;

        if (!hasStarted) {
            barEl.style.width = '0%';
            return;
        }

        if (staticProgress) {
            barEl.style.width = '100%';
            return;
        }

        const clampedElapsed = Math.max(0, Math.min(duration, elapsedMs));
        const setWidthForElapsed = (ms) => {
            const pct = Math.max(0, Math.min(100, (ms / duration) * 100));
            barEl.style.width = `${pct}%`;
        };

        setWidthForElapsed(clampedElapsed);

        if (isPaused) {
            return;
        }

        let rafId = null;
        const startWallTime = Date.now();

        const tick = () => {
            const totalElapsed = clampedElapsed + (Date.now() - startWallTime);
            setWidthForElapsed(totalElapsed);
            if (totalElapsed < duration) {
                rafId = window.requestAnimationFrame(tick);
            }
        };

        rafId = window.requestAnimationFrame(tick);

        return () => {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
            }
        };
    }, [slides, currentIndex, isPaused, hasStarted, staticProgress, elapsedMs, slideRunKey]);

    return (
        <nav
            className="absolute top-0 left-0 right-0 z-30 flex gap-0.5 px-2 pt-0"
            aria-label="Slides navigation"
        >
            {slides.map((slide, idx) => {
                const isActive = idx === currentIndex;
                const isPast = idx < currentIndex;
                const staticWidth = isPast ? '100%' : isActive && hasStarted && staticProgress ? '100%' : '0%';

                return (
                    <button
                        key={slide.id || idx}
                        type="button"
                        aria-current={isActive ? 'step' : undefined}
                        aria-label={`Go to slide ${idx + 1} of ${slides.length}`}
                        className="group flex-1 min-h-11 pt-2.5 pb-4 flex items-start bg-transparent border-none p-0 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            onJump(idx);
                        }}
                    >
                        <span className="w-full h-1.5 group-hover:h-2.5 group-focus-visible:h-2.5 bg-gray-500/50 rounded-full overflow-hidden transition-all block">
                            <span
                                ref={isActive ? activeBarRef : null}
                                className={clsx("h-full block rounded-full", progressColorClass)}
                                style={!isActive ? { width: staticWidth } : undefined}
                            />
                        </span>
                    </button>
                );
            })}
        </nav>
    );
});

ProgressBars.displayName = 'ProgressBars';

ProgressBars.propTypes = {
    slides: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        duration: PropTypes.number
    })).isRequired,
    currentIndex: PropTypes.number.isRequired,
    progressColorClass: PropTypes.string.isRequired,
    onJump: PropTypes.func.isRequired,
    staticProgress: PropTypes.bool,
    isPaused: PropTypes.bool,
    hasStarted: PropTypes.bool,
    elapsedMs: PropTypes.number,
    slideRunKey: PropTypes.number,
};

export default ProgressBars;
