import Track from './Track';
import React from 'react';
import clsx from 'clsx';
import { motion, animate, useReducedMotion } from 'framer-motion';
import { DEFAULT_VIBE, OLYMPIC_RUN_LAP_METERS, OLYMPIC_VELODROME_METERS } from '../utils/dataProcessor';
import ShareDialog from './ShareDialog';

const LARGE_TEXT_LENGTH_THRESHOLD = 8;
const MEDIUM_TEXT_LENGTH_THRESHOLD = 6;
export const DRAMATIC_DELAY = 1;
export const STAGGER_DELAY = 0.65;
const INTRO_DELAY = 0.8;
const T_REX_SPEED_MPH = 18;

// Animation Constants for Summary Slide
const COUNTUP_DURATION = 1.2;
const COUNTUP_DELAYS = [0, 0.15, 0.3, 0.45];
const COUNTUP_ANIMATION_END = Math.max(...COUNTUP_DELAYS) + COUNTUP_DURATION;
const VIBE_STAGGER_DELAY = 0.5;
const USERNAME_STAMP_DELAY = 0.5;

const CountUp = ({ value, label, delay = 0 }) => {
    const ref = React.useRef(null);
    const reducedMotion = useReducedMotion();
    const numericValue = typeof value === 'string'
        ? parseFloat((value || "0").replace(/,/g, ''))
        : (value || 0);
    const isInt = Number.isInteger(numericValue);

    const finalString = isInt
        ? Math.round(numericValue).toLocaleString()
        : numericValue.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    React.useEffect(() => {
        if (reducedMotion) {
            if (ref.current) ref.current.textContent = finalString;
            return undefined;
        }
        const controls = animate(0, numericValue, {
            duration: COUNTUP_DURATION,
            delay: delay,
            ease: "easeOut",
            onUpdate: (v) => {
                if (ref.current) {
                    ref.current.textContent = isInt
                        ? Math.round(v).toLocaleString()
                        : v.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
                }
            }
        });
        return controls.stop;
    }, [numericValue, delay, isInt, reducedMotion, finalString]);

    const length = finalString.length;

    let fontSizeClass = "text-4xl md:text-6xl";
    if (length > LARGE_TEXT_LENGTH_THRESHOLD) {
        fontSizeClass = "text-2xl md:text-4xl";
    } else if (length > MEDIUM_TEXT_LENGTH_THRESHOLD) {
        fontSizeClass = "text-3xl md:text-5xl";
    }

    return (
        <div className="text-center">
            <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: reducedMotion ? 0 : delay, duration: reducedMotion ? 0 : 0.5 }}
            >
                <p className={clsx("font-black tabular-nums", fontSizeClass)}>
                    <span ref={ref}>{reducedMotion ? finalString : '0'}</span>
                </p>
                <p className="text-sm md:text-base uppercase tracking-widest opacity-80">{label}</p>
            </motion.div>
        </div>
    );
};

export const SlideContainer = ({ children, textColor, className, smallPadding = false, largePadding = false, centerContent = false }) => (
  <div className={clsx(
      "w-full min-h-full flex flex-col px-6 pb-24 md:pb-safe items-center text-center",
      smallPadding ? "pt-[calc(6.25rem+env(safe-area-inset-top))] md:pt-20" : largePadding ? "pt-[calc(6.75rem+env(safe-area-inset-top))] md:pt-28" : "pt-[calc(6.25rem+env(safe-area-inset-top))] md:pt-20",
      className
  )}>
    <div className={clsx(textColor, "w-full flex-1 flex flex-col items-center relative", centerContent ? "justify-center" : "justify-start")}>
        {children}
    </div>
  </div>
);

// Consistent Header Class
const HeaderClass = "text-3xl md:text-4xl font-bold mb-8";
// Consistent Content Layout Class
const BaseContentClass = "flex-1 flex flex-col justify-start w-full items-center";

export const IntroSlide = React.memo(function IntroSlide({ data, textColor }) {
  return (
    <SlideContainer textColor={textColor} largePadding={true}>
        <div className={clsx(BaseContentClass, "pt-24")}>
            <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-4xl md:text-6xl font-black mb-4 uppercase tracking-tighter"
            >
            Your Year <br/> in Activity
            </motion.h1>
            <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: INTRO_DELAY }}
                className="text-xl font-bold"
            >
                {data.year}
            </motion.p>
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
                transition={{ delay: INTRO_DELAY + 0.4 }}
                className="mt-8 text-6xl md:text-8xl"
            >
                🔥
            </motion.div>
        </div>
    </SlideContainer>
  );
});

export const PercentSlide = React.memo(function PercentSlide({ data, theme, textColor }) {
    return (
      <SlideContainer textColor={textColor} centerContent={true}>
        <h2 className={HeaderClass}>Life in Motion</h2>
        <div className="flex-1 flex flex-col justify-evenly w-full items-center gap-8 pt-8">
            <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: DRAMATIC_DELAY - 2 }}
                className="mb-8"
            >
                <p className={clsx("text-6xl md:text-8xl font-black mb-2", theme.bg === 'bg-brand-orange' ? "text-white" : "text-brand-orange")}>
                    {data.percentTimeMoving.toFixed(1)}%
                </p>
                <p className={clsx("text-xl font-bold", theme.bg === 'bg-brand-orange' ? "text-white" : "")}>of your year spent moving</p>
            </motion.div>

            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: DRAMATIC_DELAY }}
                className="max-w-md px-4"
            >
                <p className="text-lg">For comparison, you spent about <span className="font-bold">29%</span> of your year sleeping.</p>
            </motion.div>

            <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: DRAMATIC_DELAY + 0.5 }}
                className="max-w-md bg-white/10 p-6 rounded-xl backdrop-blur-sm"
            >
                <p className="text-xl font-bold italic opacity-90">
                    &quot;You were definitely awake for the fun parts.&quot;
                </p>
            </motion.div>
        </div>
    </SlideContainer>
    );
});

export const OlympicsSlide = React.memo(function OlympicsSlide({ data, textColor }) {
    // Collect available stats
    const stats = [];
    if (data.olympics.poolLengths > 0) {
        stats.push({ emoji: "🏊", text: `${data.olympics.poolLengths} Olympic Pool lengths` });
    }
    if (data.olympics.runLaps > 0) {
        stats.push({ emoji: "🏃", text: `${data.olympics.runLaps} laps of Olympic track (${OLYMPIC_RUN_LAP_METERS}m)` });
    }
    if (data.olympics.rideLaps > 0) {
        stats.push({ emoji: "🚴", text: `${data.olympics.rideLaps} laps of Velodrome` });
    }

    if (stats.length === 0) return null;

    // Show up to 3 stats
    const displayStats = stats.slice(0, 3);

    return (
        <SlideContainer textColor={textColor}>
            <h2 className={HeaderClass}>LA 2028 Calling?</h2>

            <div className="flex-1 flex flex-col justify-start pt-8 gap-8 w-full items-center">
                <div className="flex flex-col gap-6 w-full max-w-lg">
                    {displayStats.map((stat, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ x: -50, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: DRAMATIC_DELAY + (idx * 0.4) }}
                            className="flex items-center gap-6 p-4 bg-white/5 rounded-xl backdrop-blur-sm"
                        >
                            <span className="text-5xl">{stat.emoji}</span>
                            <span className="text-xl font-bold text-left">{stat.text}</span>
                        </motion.div>
                    ))}
                </div>

                <motion.div
                     initial={{ scale: 0.9, opacity: 0 }}
                     animate={{ scale: 1, opacity: 1 }}
                     transition={{ delay: DRAMATIC_DELAY + 2.0 }}
                     className="mt-8 bg-current/10 p-6 rounded-xl max-w-md"
                >
                    <p className="font-bold italic">
                        &quot;But you wouldn&apos;t have broken any World Records. Sorry. Try again in 2028. 🥇&quot;
                    </p>
                </motion.div>
            </div>
        </SlideContainer>
    );
});

export const ShortestSlide = React.memo(function ShortestSlide({ data, textColor }) {
    if (!data.shortestActivity) return null;

    return (
        <SlideContainer textColor={textColor} centerContent={true}>
            <h2 className={HeaderClass}>What Was This One, BTW?</h2>

            <div className={clsx(BaseContentClass, "pt-8")}>
                <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: DRAMATIC_DELAY - 1.5 }}
                    className="p-8 border-4 border-current rounded-full w-64 h-64 flex flex-col items-center justify-center mb-8 bg-white/5 relative"
                >
                    <p className="text-4xl font-black">{data.shortestActivity.distanceKm} km</p>
                    <p className="text-sm font-bold uppercase mt-2 max-w-[150px] truncate">{data.shortestActivity.type}</p>
                </motion.div>

                {data.shortestActivity.id && (
                    <motion.a
                        href={`https://www.strava.com/activities/${data.shortestActivity.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: DRAMATIC_DELAY - 0.5 }}
                        className="mb-8 px-6 py-2 bg-white/20 hover:bg-white/30 rounded-full text-sm font-bold uppercase tracking-wider backdrop-blur-sm transition-colors"
                    >
                        View on Strava
                    </motion.a>
                )}

                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: DRAMATIC_DELAY }}
                >
                    <p className="text-xl font-bold mb-2">
                         &quot;{data.shortestActivity.name}&quot;
                    </p>
                    <p className="opacity-80 italic">Short, sweet, and complete. Every step counts!</p>
                </motion.div>
            </div>
        </SlideContainer>
    );
});

export const ElevationSlide = React.memo(function ElevationSlide({ data, theme, textColor }) {
    return (
      <SlideContainer textColor={textColor}>
        <h2 className={HeaderClass}>The Climb</h2>

        <div className="flex-1 flex flex-col justify-center w-full items-center">
            <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 1, delay: 0.5 }}
                className="flex items-end justify-center gap-1 mb-8 mt-12"
            >
                <div className="w-8 h-16 bg-current opacity-20 rounded-t-lg"></div>
                <div className="w-12 h-24 bg-current opacity-40 rounded-t-lg"></div>
                <div className="w-16 h-40 bg-current opacity-60 rounded-t-lg"></div>
                <div className="w-20 h-64 bg-current rounded-t-lg relative flex flex-col items-center justify-end">
                     <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 2 }}
                        className="absolute -top-16 left-1/2 -translate-x-1/2 font-black text-2xl whitespace-nowrap z-10"
                     >
                         {data.elevation.total}m
                     </motion.div>
                </div>
            </motion.div>

            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: DRAMATIC_DELAY }}
                className="text-xl font-bold max-w-md"
            >
                That&apos;s equal to stacking Big Ben <span className={clsx("text-3xl block my-2", theme.bg === 'bg-brand-orange' ? "text-white" : "text-brand-orange")}>{data.elevation.bigBenCount} times! 🕰️</span>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: DRAMATIC_DELAY + 0.8 }}
                className="bg-white/10 backdrop-blur-md p-6 rounded-2xl max-w-sm mt-8"
            >
                <p className="text-lg md:text-xl font-medium leading-relaxed">
                    &quot;There&apos;s always gonna be another mountain....&quot;
                </p>
            </motion.div>
        </div>
    </SlideContainer>
    );
});

export const FuelSlide = React.memo(function FuelSlide({ data, textColor }) {
    return (
      <SlideContainer textColor={textColor} centerContent={true}>
        <h2 className={HeaderClass}>The Fuel Tank</h2>

        <div className="flex-1 flex flex-col justify-start pt-8 gap-8 w-full items-center">
            <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", duration: 1.5, delay: 0.5 }}
                className="text-[8rem] mb-8"
            >
                🍕
            </motion.div>

            <div className="flex flex-col gap-8 text-xl font-bold mt-12">
                <motion.p
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: DRAMATIC_DELAY }}
                >
                    Estimated <span className="text-3xl font-black">{data.totalCalories.toLocaleString()}</span> calories
                </motion.p>
                 <motion.p
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: DRAMATIC_DELAY + 1 }}
                    className="opacity-90"
                >
                    You earned <span className="text-2xl font-black text-brand-orange">{data.food.pizza}</span> Slices of Pizza! <br/>
                    <span className="text-sm font-normal opacity-70">(Zero guilt attached)</span>
                </motion.p>
            </div>
        </div>
    </SlideContainer>
    );
});

export const PaceSlide = React.memo(function PaceSlide({ data, textColor }) {
    return (
      <SlideContainer textColor={textColor} centerContent={true}>
        <h2 className={HeaderClass}>The Consistent Cruiser</h2>

        <div className={clsx(BaseContentClass, "pt-8")}>
            <div className="flex-1 flex flex-col justify-start w-full max-w-md gap-8">
                {data.averagePace.run && (
                    <motion.div
                        initial={{ x: -50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: DRAMATIC_DELAY - 1.5 }}
                        className="flex items-center justify-between p-6 border-2 border-current rounded-xl"
                    >
                        <div className="text-left">
                            <p className="text-sm font-bold uppercase opacity-70">Avg Run Pace</p>
                            <p className="text-4xl font-black">{data.averagePace.run}</p>
                        </div>
                        <span className="text-4xl">🏃</span>
                    </motion.div>
                )}

                 {data.averagePace.ride && (
                    <motion.div
                        initial={{ x: 50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: DRAMATIC_DELAY - 0.5 }}
                        className="flex items-center justify-between p-6 border-2 border-current rounded-xl"
                    >
                        <div className="text-left">
                            <p className="text-sm font-bold uppercase opacity-70">Avg Ride Speed</p>
                            <p className="text-4xl font-black">{data.averagePace.ride}</p>
                        </div>
                        <span className="text-4xl">🚴</span>
                    </motion.div>
                )}

                {data.averagePace.marathon && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: DRAMATIC_DELAY + 0.5 }}
                        className="mt-4 p-6 bg-white/5 rounded-xl backdrop-blur-sm"
                    >
                         <p className="text-sm font-bold uppercase opacity-70 mb-2">Marathon at your average pace</p>
                         <p className="text-3xl font-black mb-2">{data.averagePace.marathon.time}</p>
                         <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: DRAMATIC_DELAY + 1.5 }}
                            className="opacity-80 text-sm"
                         >
                            A fun pace comparison, not a race prediction. {Math.abs(data.averagePace.marathon.percentSlower)}% {data.averagePace.marathon.percentSlower < 0 ? 'faster' : 'slower'} than Mo Farah&apos;s marathon time.
                         </motion.p>
                    </motion.div>
                )}

                {!data.averagePace.run && !data.averagePace.ride && (
                     <p className="text-xl">Just cruising at your own speed.</p>
                )}
            </div>
        </div>
    </SlideContainer>
    );
});

export const SpeedSlide = React.memo(function SpeedSlide({ data, textColor }) {
    return (
      <SlideContainer textColor={textColor} centerContent={true}>
        <h2 className={HeaderClass}>The Need for Speed</h2>

        <div className="flex-1 flex flex-col justify-evenly pt-8 gap-8 w-full items-center">
            <motion.div
                aria-hidden="true"
                animate={{ x: [-10, 10, -10] }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                className="text-8xl"
            >
                🦖
            </motion.div>

            <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: DRAMATIC_DELAY - 1 }}
                className=""
            >
                <p className="text-sm uppercase font-bold opacity-70 mb-2">Top Speed Reached</p>
                <p className="text-7xl font-black italic tabular-nums">{data.speed.max} <span className="text-3xl not-italic">mph</span></p>
            </motion.div>

            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: DRAMATIC_DELAY }}
                className="text-lg max-w-sm"
            >
                {data.speed.max > T_REX_SPEED_MPH
                    ? `Faster than a T-Rex (${T_REX_SPEED_MPH} mph). Unstoppable momentum!`
                    : `A T-Rex hits ${T_REX_SPEED_MPH} mph — plenty of room to enjoy every mile at your own pace.`}
            </motion.p>
        </div>
    </SlideContainer>
    );
});

export const SlowestSlide = React.memo(function SlowestSlide({ data, textColor }) {
    if (!data.speed.slowestActivity) return null;

    return (
        <SlideContainer textColor={textColor} centerContent={true}>
            <h2 className={HeaderClass}>Slow and Steady Wins... a Race</h2>

            <div className="flex-1 flex flex-col justify-center gap-6 w-full items-center">
                <motion.div
                    aria-hidden="true"
                    initial={{ x: -100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 3, ease: "linear" }}
                    className="text-8xl"
                >
                    🐌
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: DRAMATIC_DELAY }}
                    className="bg-white/10 p-6 rounded-xl backdrop-blur-sm max-w-md relative"
                >
                    <p className="text-xl font-bold mb-4 line-clamp-2">&quot;{data.speed.slowestActivity.name}&quot;</p>
                    <p className="opacity-90">
                        Was <span className="font-black text-brand-orange tabular-nums">{data.speed.diffPercent}%</span> slower than your fastest.
                    </p>
                    <p className="mt-4 text-sm font-bold uppercase tracking-widest opacity-70">Taking in the scenery?</p>

                    {data.speed.slowestActivity.id && (
                        <motion.a
                            href={`https://www.strava.com/activities/${data.speed.slowestActivity.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 1 }}
                            className="absolute -bottom-14 left-0 right-0 mx-auto w-max px-6 py-2.5 bg-white/20 hover:bg-white/30 rounded-full text-sm font-bold uppercase tracking-wider backdrop-blur-sm transition-colors"
                        >
                            View on Strava
                        </motion.a>
                    )}
                </motion.div>
            </div>
        </SlideContainer>
    );
});

export const HeatmapSlide = React.memo(function HeatmapSlide({ data, theme, textColor }) {
    // Trim leading/trailing zeros
    const hourly = data.charts.hourly;
    const firstActive = hourly.findIndex(v => v > 0);
    const lastActive = hourly.findLastIndex(v => v > 0);

    // If no data, fallback to full range
    const startIdx = firstActive === -1 ? 0 : firstActive;
    const endIdx = lastActive === -1 ? 23 : lastActive;

    const displayData = hourly.slice(startIdx, endIdx + 1);
    const maxVal = Math.max(...displayData);

    // Original peak logic relative to full day
    const peakHour = hourly.indexOf(Math.max(...hourly));

    return (
        <SlideContainer textColor={textColor} centerContent={true}>
            <h2 className={HeaderClass}>Clockwatcher</h2>

            <div className={clsx(BaseContentClass, "pt-8")}>
                <div className="flex flex-col w-full max-w-md" aria-hidden="true">
                    <div className="flex items-end gap-1 h-48 mb-2 w-full justify-between">
                        {displayData.map((val, idx) => {
                            const actualHour = startIdx + idx;
                            return (
                                <motion.div
                                    key={actualHour}
                                    initial={{ height: 0 }}
                                    animate={{ height: `${maxVal > 0 ? (val / maxVal) * 100 : 0}%` }}
                                    transition={{ delay: idx * 0.05 + 0.5 }}
                                    className={clsx("flex-1 rounded-t-sm min-h-[4px]", actualHour === peakHour ? (theme.bg === 'bg-brand-orange' ? "bg-brand-gold" : "bg-brand-orange") : "bg-current opacity-50")}
                                />
                            );
                        })}
                    </div>

                    {/* X-Axis Legend */}
                    <div className="flex justify-between text-xs font-bold opacity-70 px-1 tabular-nums">
                        <span>{startIdx}:00</span>
                        {endIdx - startIdx > 6 && (
                            <span>{Math.floor((startIdx + endIdx) / 2)}:00</span>
                        )}
                        <span>{endIdx}:00</span>
                    </div>
                </div>

                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: DRAMATIC_DELAY }}
                    className="mt-6"
                >
                    <p className="text-2xl font-bold">
                        You were most active at <span className={clsx("text-4xl block my-2 tabular-nums", theme.bg === 'bg-brand-orange' ? "text-white" : "")}>{peakHour}:00</span>
                    </p>
                </motion.div>

                {data.clockwatcher && (data.clockwatcher.earliest || data.clockwatcher.latest) && (
                    <div className="mt-8 flex justify-around w-full max-w-md">
                        {[
                            { type: 'earliest', label: 'Earliest', time: data.clockwatcher.earliest, delay: 1.0 },
                            { type: 'latest', label: 'Latest', time: data.clockwatcher.latest, delay: 1.5 },
                        ].map((stat) => stat.time && (
                            <motion.div
                                key={stat.type}
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: DRAMATIC_DELAY + stat.delay }}
                            >
                                <p className="text-xs uppercase font-bold opacity-70 mb-1">{stat.label}</p>
                                <p className="text-xl font-black tabular-nums">{stat.time}</p>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </SlideContainer>
    );
});

export const WeeklyPatternSlide = React.memo(function WeeklyPatternSlide({ data, theme, textColor }) {
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const fullDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const maxVal = Math.max(...data.charts.daily);

    // Identify top 3 days
    const indexedDaily = data.charts.daily.map((val, i) => ({ val, i }));
    // Sort descending by value
    indexedDaily.sort((a, b) => b.val - a.val);

    // Create a map of index -> rank (0, 1, 2 for top 3)
    const rankMap = {};
    indexedDaily.slice(0, 3).forEach((item, rank) => {
        if (item.val > 0) rankMap[item.i] = rank;
    });

    const topDayIndex = indexedDaily[0].i;
    const comments = {
        0: "Mondays don't look forward to you!",
        1: "Tuesday? You're definitely not a procrastinator.",
        2: "Peak of the week. Literally.",
        3: "Almost the weekend. Push through!",
        4: "Friday energy — straight into the weekend.",
        5: "Making the most of your Saturday!",
        6: "Saving the best for last, I see."
    };
    const comment = comments[topDayIndex];

    return (
        <SlideContainer textColor={textColor} centerContent={true}>
            <h2 className={HeaderClass}>The Weekly Grind</h2>

            <div className={clsx(BaseContentClass, "pt-8")}>
                <div className="w-full max-w-md relative h-64 mb-8">
                     <ul className="flex items-end h-full w-full px-4 gap-1 list-none m-0 p-0" aria-label="Activities by day of week">
                         {data.charts.daily.map((val, idx) => {
                             const heightPercent = maxVal > 0 ? (val / maxVal) * 80 : 0;

                             // Determine color based on rank
                             const podiumColors = { 0: 'bg-[#FFD700]', 1: 'bg-[#C0C0C0]', 2: 'bg-[#CD7F32]' };
                             const rank = rankMap[idx];
                             const barColor = podiumColors[rank] ?? (theme.bg === 'bg-brand-orange' ? "bg-black" : "bg-brand-orange");

                             // Fix mobile hover states: Top 3 always visible (rank 0, 1, 2)
                             // Others show on hover
                             const isPodium = rank !== undefined; // rank is 0,1,2
                             const tooltipClass = isPodium
                                 ? "absolute -top-8 left-1/2 -translate-x-1/2 opacity-100 text-xs font-bold bg-black text-white px-2 py-1 rounded tabular-nums"
                                 : "absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-bold bg-black text-white px-2 py-1 rounded tabular-nums";

                             // Text color handling for non-podium days
                             const dayTextColorClass = (!isPodium) ? "opacity-75" : "";

                             return (
                                 <li key={idx} className="flex flex-col items-center gap-2 h-full justify-end flex-1">
                                     <span className="sr-only">{fullDays[idx]}: {val} activities</span>
                                     <motion.div
                                        aria-hidden="true"
                                        initial={{ height: 0 }}
                                        animate={{ height: `${heightPercent}%` }}
                                        transition={{ delay: idx * 0.1 + 0.5, type: 'spring' }}
                                        className={clsx("w-full rounded-t-lg relative group", barColor)}
                                     >
                                         <div className={tooltipClass}>
                                             {val}
                                         </div>
                                     </motion.div>
                                     <span aria-hidden="true" className={clsx("font-bold", dayTextColorClass)}>{days[idx]}</span>
                                 </li>
                             );
                         })}
                     </ul>
                </div>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: DRAMATIC_DELAY }}
                    className="text-xl font-bold opacity-90"
                >
                    Your week in motion.
                </motion.p>

                {comment && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: DRAMATIC_DELAY + 0.5 }}
                        className="bg-white/10 backdrop-blur-md p-6 rounded-2xl max-w-sm mt-8"
                    >
                        <p className="text-lg md:text-xl font-medium leading-relaxed">
                            &quot;{comment}&quot;
                        </p>
                    </motion.div>
                )}
            </div>
        </SlideContainer>
    );
});

export const KudosSlide = React.memo(function KudosSlide({ data, textColor }) {
    // Logic to remove decimal if .0
    const formattedKudosRatio = parseFloat(data.kudosRatio).toString();

    return (
        <SlideContainer textColor={textColor} centerContent={true}>
            <h2 className={HeaderClass}>The Social Butterfly</h2>

            <div className={clsx(BaseContentClass, "pt-8")}>
                <motion.div
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", bounce: 0.6, delay: 0.5 }}
                    className="text-[8rem] mb-8"
                >
                    👍
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: DRAMATIC_DELAY }}
                    className="bg-white/10 p-8 rounded-2xl backdrop-blur-sm"
                >
                    <p className="text-6xl font-black mb-4">{formattedKudosRatio}</p>
                    <p className="text-xl font-bold">high-fives for every km you moved!</p>
                </motion.div>
            </div>
        </SlideContainer>
    );
});

export const NewActivitySlide = React.memo(function NewActivitySlide({ data, textColor }) {
  return (
      <SlideContainer textColor={textColor} centerContent={true}>
          <h2 className={HeaderClass}>A Sport You Explored</h2>
          <div className="flex-1 flex flex-col justify-start gap-8 w-full items-center pt-8 pb-24">
              <motion.div
                initial={{ rotate: -10, scale: 0.8, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                transition={{ delay: DRAMATIC_DELAY, duration: 0.5 }}
                className="p-8 border-4 border-current rounded-3xl relative flex flex-col gap-6 items-center"
              >
                  <div className="text-5xl md:text-7xl">🆕</div>
                  <div className="text-2xl md:text-4xl font-black uppercase">{data.newActivity.type}</div>
                  <p className="opacity-80">First recorded this year on {new Date(data.newActivity.firstDate).toLocaleDateString()}</p>

                  {data.newActivity.id && (
                      <motion.a
                          href={`https://www.strava.com/activities/${data.newActivity.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: DRAMATIC_DELAY + 0.2 }}
                          className="absolute -bottom-14 left-0 right-0 mx-auto w-max px-6 py-2 bg-white/20 hover:bg-white/30 rounded-full text-sm font-bold uppercase tracking-wider backdrop-blur-sm transition-colors"
                      >
                          View on Strava
                      </motion.a>
                  )}
              </motion.div>
          </div>
      </SlideContainer>
  );
});

export const LocationSlide = React.memo(function LocationSlide({ data, textColor }) {
    // Dynamic sizing based on length
    const nameLength = data.topLocation.name.length;
    let textSizeClass = "text-4xl md:text-6xl"; // Default (Short)

    if (nameLength > 20) {
        textSizeClass = "text-xl md:text-2xl"; // Extra Long
    } else if (nameLength > 14) {
        textSizeClass = "text-2xl md:text-4xl"; // Long
    } else if (nameLength > 8) {
        textSizeClass = "text-3xl md:text-5xl"; // Medium
    }

    return (
        <SlideContainer textColor={textColor} centerContent={true}>
            <h2 className={HeaderClass}>Your Favourite Playground</h2>
            <div className="flex-1 flex flex-col justify-evenly gap-8 w-full items-center pt-8">
                <motion.div
                    className="text-8xl md:text-9xl"
                    initial={{ scale: 0, rotate: -180, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: "spring", bounce: 0.5, duration: 1.5, delay: DRAMATIC_DELAY }}
                >
                    📍
                </motion.div>
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: DRAMATIC_DELAY + 0.5, type: "spring" }}
                >
                    <h3 className={clsx(textSizeClass, "font-black uppercase leading-tight max-w-full break-words")}>
                        {data.topLocation.name}
                    </h3>
                    <p className="mt-4 text-xl opacity-80">{data.topLocation.count} activities here</p>
                </motion.div>
            </div>
        </SlideContainer>
    );
});

const CalendarIcon = ({ month, rank, delay = 0 }) => {
    const abbr = month.substring(0, 3).toUpperCase();

    // Determine the text to display inside the calendar
    const rankText = rank === 1 ? '1st' : rank === 2 ? '2nd' : rank === 3 ? '3rd' : null;

    return (
        <div className="relative group">
            <div className="w-16 h-20 bg-white border-2 border-current rounded-lg flex flex-col overflow-hidden relative shadow-[2px_2px_0px_rgba(0,0,0,0.2)]">
                {/* Header */}
                <div className="h-1/3 w-full bg-brand-orange border-b-2 border-current flex items-center justify-center z-10">
                    <span className="text-white font-bold text-xs tracking-wider">{abbr}</span>
                </div>

                {/* Rings */}
                <div className="absolute -top-[2px] left-3 w-1.5 h-2.5 bg-white border-2 border-current rounded-full z-20"></div>
                <div className="absolute -top-[2px] right-3 w-1.5 h-2.5 bg-white border-2 border-current rounded-full z-20"></div>

                {/* Body */}
                <div className="flex-1 bg-white relative flex items-center justify-center">
                     {/* Fold */}
                     <div className="absolute bottom-1 right-1 w-3 h-3 bg-white border-l-2 border-t-2 border-current rounded-tl-sm z-10"></div>

                     {/* Rank Text (Handwritten style) */}
                     {rankText && (
                        <div className="relative z-0">
                            <motion.span
                                initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
                                animate={{ opacity: 1, scale: 1, rotate: -5 }}
                                transition={{ delay: delay, duration: 0.4, type: "spring", bounce: 0.5 }}
                                className="text-black font-marker text-2xl tracking-tighter block transform -rotate-6"
                            >
                                {rankText}
                            </motion.span>

                            {/* Circle for 1st place */}
                            {rank === 1 && (
                                <svg className="absolute -top-2 -left-3 w-14 h-14 pointer-events-none overflow-visible stroke-brand-orange" viewBox="0 0 100 100">
                                    <motion.path
                                        d="M 20,50 a 30,30 0 1,1 60,0 a 30,30 0 1,1 -60,0"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="8"
                                        strokeLinecap="round"
                                        initial={{ pathLength: 0, opacity: 0 }}
                                        animate={{ pathLength: 1, opacity: 0.8 }}
                                        transition={{ delay: delay + 0.5, duration: 0.6, ease: "easeInOut" }}
                                    />
                                </svg>
                            )}
                        </div>
                     )}
                </div>
            </div>
        </div>
    );
};

export const TopMonthsSlide = React.memo(function TopMonthsSlide({ data, textColor }) {
    const getRank = React.useCallback((monthName) => {
        const index = data.topMonthsByDistance.findIndex(m => m.month === monthName);
        return index !== -1 ? index + 1 : null;
    }, [data.topMonthsByDistance]);

    // Calculate delay for each rank to animate in sequence: 3rd -> 2nd -> 1st
    // Grid reveal starts at DRAMATIC_DELAY. Let's say it takes 0.6s (12 * 0.05).
    // So writing starts at DRAMATIC_DELAY + 1.0s
    const BASE_WRITE_DELAY = DRAMATIC_DELAY + 1.2;

    const topMonth = data.topMonthsByDistance[0]?.month || "this year";

    return (
        <SlideContainer textColor={textColor}>
            <h2 className={HeaderClass}>Peak Performance Months</h2>

            <div className={clsx(BaseContentClass, "pt-8")}>
                <div className="grid grid-cols-3 md:grid-cols-4 gap-x-6 gap-y-6 mb-8">
                    {data.monthlyStats.map((stat, idx) => {
                        const rank = getRank(stat.month);

                        // Determine delay based on rank (3rd first, then 2nd, then 1st)
                        // If no rank, no delay passed (doesn't matter)
                        let writeDelay = 0;
                        if (rank === 3) writeDelay = BASE_WRITE_DELAY;
                        if (rank === 2) writeDelay = BASE_WRITE_DELAY + 0.8;
                        if (rank === 1) writeDelay = BASE_WRITE_DELAY + 1.6;

                        return (
                            <motion.div
                                key={stat.month}
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: DRAMATIC_DELAY - 1 + (idx * 0.05) }}
                                className="flex flex-col items-center"
                            >
                                 <CalendarIcon month={stat.month} rank={rank} delay={writeDelay} />
                            </motion.div>
                        );
                    })}
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: BASE_WRITE_DELAY + 2.5 }}
                    className="max-w-md bg-white/10 p-6 rounded-xl backdrop-blur-sm mt-4"
                >
                    <p className="text-xl font-bold italic opacity-90">
                        &quot;{topMonth} was absolutely legendary!&quot;
                    </p>
                </motion.div>
            </div>
        </SlideContainer>
    );
});

export const SummarySlide = React.memo(function SummarySlide({ data, theme, textColor, traits }) {
    const [showShareDialog, setShowShareDialog] = React.useState(false);

    // Support array or string for backward compatibility
    const vibeArray = Array.isArray(data.vibe) ? data.vibe : [data.vibe];

    return (
        <div className="w-full min-h-full flex flex-col px-6 pt-[calc(6.25rem+env(safe-area-inset-top))] pb-safe md:pt-20 items-center justify-between text-center">
            <div className={clsx("flex-1 w-full flex flex-col items-center justify-center", textColor)}>
                <div className={clsx("w-full flex flex-col items-center justify-center p-5 md:p-6 rounded-2xl relative", theme.bg, textColor)}>
                    <h2 className="text-4xl font-black mb-3 tracking-tighter">
                        SPLIT  <span className={theme.bg === 'bg-brand-orange' ? "text-zinc-950" : "text-brand-orange"}>TAPE</span>
                    </h2>
                    <div className="w-28 mb-2"><Track/></div>
                    <h3 className="text-xl md:text-2xl font-bold mb-5 uppercase opacity-85">{data.year} Mix</h3>

                    <div className="grid grid-cols-2 gap-5 w-full max-w-lg mb-4">
                        <CountUp value={data.totalActivities} label="Activities" delay={COUNTUP_DELAYS[0]} />
                        <CountUp value={data.totalHours} label="Hours" delay={COUNTUP_DELAYS[1]} />
                        <CountUp value={data.totalDistance} label="Km" delay={COUNTUP_DELAYS[2]} />
                        <CountUp value={data.totalCalories} label="Cals" delay={COUNTUP_DELAYS[3]} />
                    </div>

                    {vibeArray.length > 0 && traits && (
                        <div className="flex flex-col items-center gap-2 opacity-85 mb-4 w-full">
                            {vibeArray.map((vibe, idx) => {
                                const trait = traits[vibe] || traits[DEFAULT_VIBE];
                                return (
                                    <motion.div
                                        key={vibe}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: COUNTUP_ANIMATION_END + (idx * VIBE_STAGGER_DELAY) }}
                                        className="flex items-center justify-center gap-2 w-full"
                                    >
                                        <span aria-hidden="true" className="text-2xl shrink-0">{trait.icon}</span>
                                        <span className="text-lg font-bold uppercase tracking-widest text-wrap">{vibe}</span>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}

                    {/* Username Addition */}
                    {data.athlete && (
                        <motion.div
                            initial={{ opacity: 0, scale: 2, rotate: 10 }}
                            animate={{ opacity: 0.75, scale: 1, rotate: -2 }}
                            transition={{
                                delay: COUNTUP_ANIMATION_END + (vibeArray.length * VIBE_STAGGER_DELAY) + USERNAME_STAMP_DELAY,
                                type: "spring",
                                stiffness: 200,
                                damping: 12
                            }}
                            className="mt-3 text-sm font-bold uppercase tracking-widest border-2 border-current px-4 py-1 rounded-md"
                        >
                            {data.athlete.username || `${data.athlete.firstname} ${data.athlete.lastname}`.trim()}
                        </motion.div>
                    )}

                </div>
            </div>

            <div className="flex flex-col items-center mt-4 mb-8 z-50 pointer-events-auto">
                <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={(e) => { e.stopPropagation(); setShowShareDialog(true); }}
                    className="px-6 py-3 min-h-11 bg-white text-black rounded-full font-bold flex items-center gap-2 shadow-lg hover:bg-gray-100 transition-colors"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Customise &amp; Share
                </button>
            </div>

            <ShareDialog
                isOpen={showShareDialog}
                onClose={() => setShowShareDialog(false)}
                data={data}
                traits={traits}
                storyThemeBg={theme?.bg}
            />
        </div>
    );
});

// 1. TOP SPORTS SLIDE
export const TopSportsSlide = React.memo(function TopSportsSlide({ data, textColor }) {
    return (
      <SlideContainer textColor={textColor}>
        <h2 className={HeaderClass}>Your Top Sports</h2>
        <p className="text-sm opacity-70">Ranked by number of activities</p>
        <div className="flex-1 flex flex-col justify-center pb-20 pt-4 w-full items-center">
            <div className="w-full max-w-md space-y-2">
                {data.topSports.map((sport, idx) => (
                    <motion.div
                        key={sport.type}
                        initial={{ x: -50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: DRAMATIC_DELAY + (idx * STAGGER_DELAY) }}
                        className="flex items-center justify-between p-4 border-2 border-current rounded-xl bg-white/5 backdrop-blur-sm"
                    >
                        <div className="flex items-center gap-4">
                            <span className="text-2xl font-black opacity-50">#{idx + 1}</span>
                            <div className="text-left">
                                <div className="font-bold text-lg">{sport.type}</div>
                                <div className="text-xs opacity-75">{sport.count} sessions</div>
                            </div>
                        </div>
                        <div className="text-xl font-bold">{sport.displayValue}</div>
                    </motion.div>
                ))}
            </div>
        </div>
    </SlideContainer>
    );
});

// 2. FUN STATS (Time Comparison) SLIDE
export const FunStatsSlide = React.memo(function FunStatsSlide({ data, theme, textColor }) {
    return (
      <SlideContainer textColor={textColor} centerContent={true}>
        <h2 className={HeaderClass}>Time Well Spent</h2>

        <div className="flex-1 flex flex-col w-full items-center justify-start gap-8 pt-8 pb-safe md:pb-12">

            {/* Middle Section: Box Centered in remaining space */}
            <div className="flex flex-col justify-center w-full items-center">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: DRAMATIC_DELAY - 1 }}
                    className="p-6 border-2 border-current rounded-2xl relative overflow-hidden w-full max-w-lg"
                >
                    <div className="relative z-10">
                        <p className="text-lg opacity-80 mb-2">You moved for</p>
                        <p className="text-5xl font-black mb-4">{data.totalHours} Hours</p>
                    </div>
                </motion.div>
            </div>

            {/* Bottom Section: Comparisons */}
            <div className="flex flex-col gap-6 w-full max-w-lg items-center">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: (DRAMATIC_DELAY - 1) + STAGGER_DELAY }}
                    className="text-lg font-medium"
                >
                    That&apos;s like listening to <br/>
                    <span className="font-black italic">&quot;{data.funComparisons.song.title}&quot;</span> <br/>
                    <span className={clsx("text-4xl font-bold", theme.bg === 'bg-brand-orange' ? "text-white" : "text-brand-orange")}>{data.funComparisons.song.count}</span> times! 💃
                </motion.div>

                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: (DRAMATIC_DELAY - 1) + STAGGER_DELAY + 0.5 }}
                    className="flex flex-col items-center text-center px-4 gap-4"
                >
                    <span className="text-4xl mt-1">🎬</span>
                    <p className="text-xl">
                        Or watching <span className="font-bold">{data.funComparisons.movie.title}</span> <span className="font-bold">{data.funComparisons.movie.count}</span> times.
                    </p>
                </motion.div>
            </div>
        </div>
    </SlideContainer>
    );
});

// 3. SPOTLIGHT / KUDOS SLIDE
export const SpotlightSlide = React.memo(function SpotlightSlide({ data, textColor }) {
    // Fallback if no kudos data
    const activity = data.mostLikedActivity || data.spotlightActivity;

    if (!activity) return null;

    return (
        <SlideContainer textColor={textColor} centerContent={true}>
            <h2 className={HeaderClass}>The Crowd Went Wild</h2>

            <div className={clsx(BaseContentClass, "pt-16")}>
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: DRAMATIC_DELAY }}
                    className="p-8 border-4 border-current rounded-3xl max-w-md w-full relative"
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0, rotate: 0 }}
                        animate={{ opacity: 1, scale: 1, rotate: 6 }}
                        transition={{ delay: 1.0 }}
                        className="absolute -top-14 right-4"
                    >
                        <div className="bg-white text-black font-bold px-4 py-2 rounded-full shadow-lg">
                            🏆 Fan Favourite
                        </div>
                    </motion.div>

                    <div className="flex justify-between items-start mb-6">
                        <span className="text-5xl">👍</span>
                        <span className="text-5xl font-black">{activity.kudos_count || 0}</span>
                    </div>

                    <h3 className="text-2xl font-black uppercase mb-2 line-clamp-2">{activity.name}</h3>
                    <p className="opacity-75 mb-6">{new Date(activity.start_date).toLocaleDateString()}</p>

                    <div className="grid grid-cols-2 gap-4 text-sm font-bold opacity-80">
                        <div className="bg-current/10 p-2 rounded-lg">
                            {Math.round(activity.distance / 1000)} km
                        </div>
                        <div className="bg-current/10 p-2 rounded-lg">
                            {Math.round(activity.moving_time / 60)} min
                        </div>
                    </div>

                    {activity.id && (
                        <motion.a
                            href={`https://www.strava.com/activities/${activity.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 1 }}
                            className="absolute -bottom-14 left-0 right-0 mx-auto w-max px-6 py-2 bg-white/20 hover:bg-white/30 rounded-full text-sm font-bold uppercase tracking-wider backdrop-blur-sm transition-colors"
                        >
                            View on Strava
                        </motion.a>
                    )}
                </motion.div>
            </div>
        </SlideContainer>
    );
});

// Helper Component for the Vibe Cards
const SingleVibeCard = ({ vibeKey, traits, delay, size = "medium" }) => {
    const trait = traits[vibeKey] || traits[DEFAULT_VIBE];

    // Size variants
    const sizes = {
        large: { icon: "text-9xl", title: "text-5xl md:text-6xl" },
        medium: { icon: "text-7xl", title: "text-3xl md:text-4xl" },
        small: { icon: "text-5xl", title: "text-xl md:text-2xl" }
    };
    const s = sizes[size];

    return (
        <div className="flex flex-col items-center">
            <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", delay: delay }}
                className={`mb-2 ${s.icon} drop-shadow-2xl`}
            >
                {trait.icon}
            </motion.div>
            <motion.h3
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: delay + 0.2 }}
                className={`font-black uppercase tracking-tight leading-none mb-2 ${s.title}`}
            >
                {vibeKey}
            </motion.h3>

            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: delay + 0.4 }}
                className="bg-white/10 backdrop-blur-md p-4 rounded-xl max-w-xs mt-2"
            >
                <p className="text-sm md:text-base font-medium leading-relaxed">
                    &quot;{trait.description}&quot;
                </p>
            </motion.div>
        </div>
    );
};

// 4. VIBE SLIDE (Replaces Old Personality Slide)
export const VibeSlide = React.memo(function VibeSlide({ data, textColor, traits }) {
    // Ensure array
    const vibes = Array.isArray(data.vibe) ? data.vibe : [data.vibe];
    const count = vibes.length;

    // Dynamic Title: "Vibe Check" (1) vs "Vibe Stack" (>1)
    const titleText = count > 1 ? "Vibe Stack" : "Vibe Check";

    return (
        <SlideContainer textColor={textColor} smallPadding>
            <h2 className="mb-6 text-xl font-bold uppercase tracking-[0.2em] opacity-60">
                {data.year} {titleText}
            </h2>

            <div className="flex-1 flex flex-col justify-center w-full items-center pb-12">

                {/* 1. SINGLE VIBE */}
                {count === 1 && (
                    <SingleVibeCard vibeKey={vibes[0]} traits={traits} delay={DRAMATIC_DELAY} size="large" />
                )}

                {/* 2. DUO STACK */}
                {count === 2 && (
                    <div className="flex flex-col gap-8 w-full max-w-md items-center">
                         <SingleVibeCard vibeKey={vibes[0]} traits={traits} delay={DRAMATIC_DELAY} size="medium" />
                         <motion.div
                            initial={{ width: 0 }} animate={{ width: "100%" }}
                            transition={{ delay: DRAMATIC_DELAY + 0.5 }}
                            className="h-0.5 bg-white/30 w-1/2"
                         />
                         <SingleVibeCard vibeKey={vibes[1]} traits={traits} delay={DRAMATIC_DELAY + 0.8} size="medium" />
                    </div>
                )}

                {/* 3. TRIO TREE */}
                {count === 3 && (
                    <div className="flex flex-col items-center gap-4 w-full h-full justify-center">
                        {/* Top: Methodology */}
                        <div className="mb-2">
                             <SingleVibeCard vibeKey={vibes[0]} traits={traits} delay={DRAMATIC_DELAY} size="medium" />
                        </div>

                        {/* Line */}
                        <motion.div
                            initial={{ height: 0 }} animate={{ height: 40 }}
                            transition={{ delay: DRAMATIC_DELAY + 0.5 }}
                            className="w-0.5 bg-white/30"
                        />

                        {/* Bottom: Chronotype & Status */}
                        <div className="flex justify-center gap-8 w-full px-4">
                            <SingleVibeCard vibeKey={vibes[1]} traits={traits} delay={DRAMATIC_DELAY + 0.8} size="small" />
                            <SingleVibeCard vibeKey={vibes[2]} traits={traits} delay={DRAMATIC_DELAY + 1.0} size="small" />
                        </div>
                    </div>
                )}
            </div>
        </SlideContainer>
    );
});

export const PersonalHighlightsSlide = React.memo(function PersonalHighlightsSlide({ data, theme, textColor }) {
    const highlights = data.personalHighlights;
    if (!highlights) return null;

    const { mostConsistentMonth, favouriteSportDay, activeWeeks, longestWeeklyStreak, sessionsPerActiveWeek } = highlights;
    const hasContent = Boolean(mostConsistentMonth || favouriteSportDay || activeWeeks > 0);
    if (!hasContent) return null;

    const dayDisplay = favouriteSportDay
        ? (favouriteSportDay.days.length > 1 ? favouriteSportDay.days.join(' & ') : favouriteSportDay.days[0])
        : null;

    const favTitle = favouriteSportDay?.isRun
        ? 'Favourite Day to Run'
        : favouriteSportDay?.sport === 'All activities'
            ? 'Favourite Day to Move'
            : `Favourite ${favouriteSportDay?.sport} Day`;

    const accentClass = theme.bg === 'bg-brand-orange' ? 'text-zinc-950' : 'text-brand-orange';

    return (
        <SlideContainer textColor={textColor} smallPadding>
            <h2 className="text-3xl md:text-4xl font-bold mb-2">Your Rhythm &amp; Habits</h2>
            <p className="text-xs uppercase tracking-widest opacity-75 mb-6">Patterns built from your logged dates</p>

            <div className="w-full max-w-md space-y-3.5 text-left">
                {mostConsistentMonth && (
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="p-4 rounded-2xl bg-white/10 border border-current/15 backdrop-blur-sm"
                    >
                        <p className="text-xs uppercase font-bold tracking-wider opacity-75">Most Consistent Month</p>
                        <div className="flex items-baseline justify-between gap-3 mt-1">
                            <p className={clsx("text-2xl md:text-3xl font-black", accentClass)}>{mostConsistentMonth.month}</p>
                            <p className="text-sm font-bold tabular-nums opacity-90">
                                {mostConsistentMonth.activeDays} / {mostConsistentMonth.daysInPeriod} days ({mostConsistentMonth.consistencyPercent}%)
                            </p>
                        </div>
                        <p className="text-xs opacity-75 mt-1">
                            Ranked by unique active days ({mostConsistentMonth.count} sessions total).
                        </p>
                    </motion.div>
                )}

                {favouriteSportDay && dayDisplay && (
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1.2 }}
                        className="p-4 rounded-2xl bg-white/10 border border-current/15 backdrop-blur-sm"
                    >
                        <p className="text-xs uppercase font-bold tracking-wider opacity-75">{favTitle}</p>
                        <div className="flex items-baseline justify-between gap-3 mt-1">
                            <p className="text-2xl md:text-3xl font-black">{dayDisplay}</p>
                            <p className="text-sm font-bold tabular-nums opacity-90">
                                {favouriteSportDay.count} of {favouriteSportDay.totalForSport} ({favouriteSportDay.sharePercent}%)
                            </p>
                        </div>
                        <p className="text-xs opacity-75 mt-1">
                            {favouriteSportDay.days.length > 1 ? 'Tied for your most frequent day.' : 'Your highest-count day of the week.'}
                        </p>
                    </motion.div>
                )}

                {activeWeeks > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1.9 }}
                        className="p-4 rounded-2xl bg-white/10 border border-current/15 backdrop-blur-sm"
                    >
                        <p className="text-xs uppercase font-bold tracking-wider opacity-75">Year-Round Rhythm</p>
                        <div className="grid grid-cols-2 gap-3 mt-2 tabular-nums">
                            <div>
                                <p className="text-2xl font-black">{activeWeeks}</p>
                                <p className="text-xs opacity-75">Active weeks ({sessionsPerActiveWeek}/wk)</p>
                            </div>
                            <div>
                                <p className="text-2xl font-black">{longestWeeklyStreak} {longestWeeklyStreak === 1 ? 'wk' : 'wks'}</p>
                                <p className="text-xs opacity-75">Longest weekly run</p>
                            </div>
                        </div>
                        <p className="text-xs opacity-75 mt-2">
                            Rest and recovery weeks are part of sustainable movement.
                        </p>
                    </motion.div>
                )}
            </div>
        </SlideContainer>
    );
});

export const YearOverYearSlide = React.memo(function YearOverYearSlide({ data, theme, textColor }) {
    const yoy = data.yearOverYear;
    if (!yoy) return null;

    const { currentYear, previousYear, isPartialYear, periodLabel, lowBaseline, current, previous, deltas } = yoy;
    const accentBg = theme.bg === 'bg-brand-orange' ? 'bg-zinc-950 text-white' : 'bg-brand-orange text-white';

    const rows = [
        {
            label: 'Activities',
            curr: current.activities.toLocaleString(),
            prev: previous.activities.toLocaleString(),
            delta: deltas?.activitiesPct,
        },
        {
            label: 'Distance',
            curr: `${current.distanceKm.toLocaleString()} km`,
            prev: `${previous.distanceKm.toLocaleString()} km`,
            delta: deltas?.distancePct,
        },
        {
            label: 'Moving Hours',
            curr: `${current.hours.toLocaleString()} hrs`,
            prev: `${previous.hours.toLocaleString()} hrs`,
            delta: deltas?.hoursPct,
        },
        {
            label: 'Elevation',
            curr: `${current.elevationM.toLocaleString()} m`,
            prev: `${previous.elevationM.toLocaleString()} m`,
            delta: deltas?.elevationPct,
        },
    ];

    const summaryLine = lowBaseline
        ? `Light ${previousYear} baseline (${previous.activities} ${previous.activities === 1 ? 'activity' : 'activities'}), so totals are shown side by side.`
        : deltas?.distancePct > 10
            ? `Big leap forward — ${deltas.distancePct}% more distance than the same ${previousYear} window.`
            : deltas?.distancePct >= -5
                ? `Steady consistency year-on-year across ${periodLabel}.`
                : `Every year has its own rhythm — ${current.activeDays} active days logged in ${currentYear}.`;

    return (
        <SlideContainer textColor={textColor} smallPadding>
            <h2 className="text-3xl md:text-4xl font-bold mb-2">
                {currentYear} vs {previousYear}
            </h2>
            <p className="text-xs uppercase tracking-widest opacity-80 mb-5">
                {isPartialYear ? `Equivalent period: ${periodLabel}` : 'Full year comparison'}
            </p>

            <div className="w-full max-w-md space-y-2.5 text-left">
                {rows.map((row, idx) => (
                    <motion.div
                        key={row.label}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 + (idx * 0.25) }}
                        className="p-3.5 rounded-xl bg-white/10 border border-current/15 backdrop-blur-sm flex items-center justify-between gap-3"
                    >
                        <div>
                            <p className="text-xs uppercase font-bold opacity-75">{row.label}</p>
                            <p className="text-xl font-black tabular-nums">{row.curr}</p>
                            <p className="text-xs opacity-75 tabular-nums">{previousYear}: {row.prev}</p>
                        </div>
                        {row.delta !== null && row.delta !== undefined && (
                            <span className={clsx("px-3 py-1 rounded-full text-sm font-black tabular-nums shrink-0", accentBg)}>
                                {row.delta >= 0 ? `+${row.delta}%` : `${row.delta}%`}
                            </span>
                        )}
                    </motion.div>
                ))}
            </div>

            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.8 }}
                className="mt-5 text-sm font-medium opacity-85 max-w-sm"
            >
                {summaryLine}
            </motion.p>
        </SlideContainer>
    );
});

