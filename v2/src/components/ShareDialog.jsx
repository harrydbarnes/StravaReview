import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import { Download, Share2, X, ShieldCheck } from 'lucide-react';
import { DEFAULT_VIBE } from '../utils/dataProcessor';

const SHARE_THEMES = {
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    swatch: '#09090b',
    bg: '#09090b',
    surface: 'rgba(255, 255, 255, 0.08)',
    border: 'rgba(255, 255, 255, 0.14)',
    text: '#ffffff',
    muted: 'rgba(255, 255, 255, 0.72)',
    accent: '#fc4c02',
    accentText: '#ffffff',
  },
  blaze: {
    id: 'blaze',
    label: 'Blaze',
    swatch: '#fc4c02',
    bg: '#fc4c02',
    surface: 'rgba(24, 24, 27, 0.18)',
    border: 'rgba(255, 255, 255, 0.25)',
    text: '#ffffff',
    muted: 'rgba(255, 255, 255, 0.86)',
    accent: '#18181b',
    accentText: '#ffffff',
  },
  paper: {
    id: 'paper',
    label: 'Paper',
    swatch: '#fafaf9',
    bg: '#fafaf9',
    surface: 'rgba(24, 24, 27, 0.06)',
    border: 'rgba(24, 24, 27, 0.14)',
    text: '#18181b',
    muted: 'rgba(24, 24, 27, 0.68)',
    accent: '#fc4c02',
    accentText: '#ffffff',
  },
  dusk: {
    id: 'dusk',
    label: 'Dusk',
    swatch: '#1a1428',
    bg: '#1a1428',
    surface: 'rgba(255, 255, 255, 0.09)',
    border: 'rgba(255, 255, 255, 0.16)',
    text: '#f8fafc',
    muted: 'rgba(248, 250, 252, 0.74)',
    accent: '#fb923c',
    accentText: '#18181b',
  },
};

const FORMATS = {
  story: { id: 'story', label: 'Story (9:16)', width: 540, height: 960 },
  square: { id: 'square', label: 'Square (1:1)', width: 540, height: 540 },
};

const mapStoryThemeToShareTheme = (storyThemeBg) => {
  if (storyThemeBg === 'bg-brand-orange') return 'blaze';
  if (storyThemeBg === 'bg-white') return 'paper';
  return 'midnight';
};

const ShareCard = ({ data, traits, format, themeKey, options }) => {
  const t = SHARE_THEMES[themeKey] || SHARE_THEMES.midnight;
  const isStory = format === 'story';
  const dims = FORMATS[format] || FORMATS.story;

  const athleteName = data.athlete
    ? (data.athlete.username || `${data.athlete.firstname || ''} ${data.athlete.lastname || ''}`.trim())
    : '';
  const vibeArray = Array.isArray(data.vibe) ? data.vibe : [data.vibe];
  const topSport = data.topSports?.[0];

  const statTiles = [
    { label: 'Activities', value: (data.totalActivities ?? 0).toLocaleString() },
    ...(options.showDistanceTime
      ? [
          { label: 'Distance', value: `${(data.totalDistance ?? 0).toLocaleString()} km` },
          { label: 'Hours', value: (data.totalHours ?? 0).toLocaleString() },
        ]
      : []),
    ...(options.showCalories
      ? [{ label: 'Est. Cals', value: (data.totalCalories ?? 0).toLocaleString() }]
      : []),
    ...(options.showElevation && data.elevation
      ? [{ label: 'Elevation', value: `${data.elevation.total.toLocaleString()} m` }]
      : []),
  ];

  const yoy = options.showYoY && data.yearOverYear ? data.yearOverYear : null;
  const yoyDistDelta = yoy?.deltas?.distancePct;

  return (
    <div
      style={{
        width: `${dims.width}px`,
        height: `${dims.height}px`,
        backgroundColor: t.bg,
        color: t.text,
        borderColor: t.border,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
      className={clsx(
        'flex flex-col justify-between box-border relative overflow-hidden select-none',
        isStory ? 'p-11' : 'p-8'
      )}
    >
      {/* Editorial Top Accent Bar */}
      <div>
        <div className="flex items-center justify-between gap-4 mb-5">
          <span
            style={{ backgroundColor: t.accent, color: t.accentText }}
            className="px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-widest"
          >
            {data.year} Year in Activity
          </span>
          {options.showName && athleteName && (
            <span
              style={{ color: t.muted, borderColor: t.border }}
              className="text-xs font-bold uppercase tracking-wider border px-3 py-1 rounded-full truncate max-w-[220px]"
            >
              {athleteName}
            </span>
          )}
        </div>

        <h3 className={clsx('font-black tracking-tighter leading-none', isStory ? 'text-6xl mb-3' : 'text-5xl mb-2')}>
          STRAVA{' '}
          <span style={{ color: t.id === 'blaze' ? '#18181b' : t.accent }}>
            WRAPPED
          </span>
        </h3>
        <p style={{ color: t.muted }} className="text-sm font-semibold uppercase tracking-[0.2em]">
          Personal Summary
        </p>
      </div>

      {/* Stat Grid */}
      <div className={clsx('grid gap-3.5 my-4', statTiles.length <= 2 ? 'grid-cols-2' : statTiles.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
        {statTiles.map((tile) => (
          <div
            key={tile.label}
            style={{ backgroundColor: t.surface, borderColor: t.border }}
            className={clsx('rounded-2xl border flex flex-col justify-center text-left', isStory ? 'p-5' : 'p-3.5')}
          >
            <div className={clsx('font-black tracking-tight tabular-nums leading-tight', isStory ? 'text-4xl' : 'text-3xl')}>
              {tile.value}
            </div>
            <div style={{ color: t.muted }} className="text-xs font-bold uppercase tracking-widest mt-1">
              {tile.label}
            </div>
          </div>
        ))}
      </div>

      {/* Highlights & Footer */}
      <div className="space-y-3">
        {options.showTopSport && topSport && (
          <div
            style={{ backgroundColor: t.surface, borderColor: t.border }}
            className="rounded-2xl border px-4 py-3 flex items-center justify-between"
          >
            <div>
              <p style={{ color: t.muted }} className="text-[11px] font-bold uppercase tracking-widest">Top Sport</p>
              <p className="text-lg font-black">{topSport.type}</p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-lg font-black">{topSport.displayValue}</p>
              <p style={{ color: t.muted }} className="text-xs font-semibold">{topSport.count} sessions</p>
            </div>
          </div>
        )}

        {yoy && (
          <div
            style={{ backgroundColor: t.surface, borderColor: t.border }}
            className="rounded-2xl border px-4 py-3 flex items-center justify-between"
          >
            <div>
              <p style={{ color: t.muted }} className="text-[11px] font-bold uppercase tracking-widest">
                {yoy.currentYear} vs {yoy.previousYear} ({yoy.periodLabel})
              </p>
              <p className="text-base font-bold tabular-nums">
                {yoy.current.distanceKm.toLocaleString()} km vs {yoy.previous.distanceKm.toLocaleString()} km
              </p>
            </div>
            {yoyDistDelta !== null && yoyDistDelta !== undefined && (
              <span
                style={{ backgroundColor: t.accent, color: t.accentText }}
                className="px-3 py-1 rounded-full text-sm font-black tabular-nums"
              >
                {yoyDistDelta >= 0 ? `+${yoyDistDelta}%` : `${yoyDistDelta}%`}
              </span>
            )}
          </div>
        )}

        {options.showVibe && vibeArray.length > 0 && traits && (
          <div className="flex flex-wrap gap-2 pt-1">
            {vibeArray.map((vibe) => {
              const trait = traits[vibe] || traits[DEFAULT_VIBE];
              return (
                <span
                  key={vibe}
                  style={{ backgroundColor: t.surface, borderColor: t.border }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-extrabold uppercase tracking-wider"
                >
                  <span aria-hidden="true">{trait.icon}</span>
                  {vibe}
                </span>
              );
            })}
          </div>
        )}

        <div className="pt-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-widest" style={{ color: t.muted }}>
          <span>Strava Review</span>
          <span>{isStory ? '9:16 Story' : '1:1 Card'}</span>
        </div>
      </div>
    </div>
  );
};

ShareCard.propTypes = {
  data: PropTypes.object.isRequired,
  traits: PropTypes.object,
  format: PropTypes.oneOf(['story', 'square']).isRequired,
  themeKey: PropTypes.string.isRequired,
  options: PropTypes.shape({
    showName: PropTypes.bool.isRequired,
    showDistanceTime: PropTypes.bool.isRequired,
    showCalories: PropTypes.bool.isRequired,
    showElevation: PropTypes.bool.isRequired,
    showTopSport: PropTypes.bool.isRequired,
    showVibe: PropTypes.bool.isRequired,
    showYoY: PropTypes.bool.isRequired,
  }).isRequired,
};

const ShareDialog = ({ isOpen, onClose, data, traits, storyThemeBg }) => {
  const dialogRef = useRef(null);
  const exportRef = useRef(null);
  const backdropPressRef = useRef(false);

  const [format, setFormat] = useState('story');
  const [themeKey, setThemeKey] = useState(() => mapStoryThemeToShareTheme(storyThemeBg));
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [options, setOptions] = useState(() => ({
    showName: Boolean(data?.athlete),
    showDistanceTime: true,
    showCalories: true,
    showElevation: false,
    showTopSport: true,
    showVibe: true,
    showYoY: Boolean(data?.yearOverYear),
  }));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      setThemeKey(mapStoryThemeToShareTheme(storyThemeBg));
      setErrorMsg('');
      setStatusMsg('');
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, storyThemeBg]);

  const canNativeShareFiles = useMemo(() => {
    if (typeof navigator === 'undefined' || typeof File === 'undefined' || !navigator.canShare || !navigator.share) {
      return false;
    }
    try {
      const probe = new File(['x'], 'probe.png', { type: 'image/png' });
      return navigator.canShare({ files: [probe] });
    } catch {
      return false;
    }
  }, []);

  const toggleOption = (key) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderPngDataUrl = async () => {
    if (!exportRef.current) {
      throw new Error('Preview is not ready yet.');
    }
    const htmlToImage = await import('html-to-image');
    const dims = FORMATS[format];
    return htmlToImage.toPng(exportRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      width: dims.width,
      height: dims.height,
    });
  };

  const triggerDownload = async (dataUrl) => {
    const filename = `strava-wrapped-${data.year}-${format}.png`;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = filename;
      link.href = blobUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownload = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const dataUrl = await renderPngDataUrl();
      await triggerDownload(dataUrl);
      setStatusMsg(`Downloaded ${format === 'story' ? '9:16 Story' : '1:1 Square'} PNG.`);
    } catch (err) {
      console.error('Error generating download:', err);
      setErrorMsg('Could not generate the PNG image. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNativeShare = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const dataUrl = await renderPngDataUrl();
      const blob = await (await fetch(dataUrl)).blob();
      const filename = `strava-wrapped-${data.year}-${format}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `My ${data.year} Strava Wrapped`,
          text: `Check out my ${data.year} year in activity!`,
          files: [file],
        });
        setStatusMsg('Shared successfully.');
      } else {
        await triggerDownload(dataUrl);
        setStatusMsg('Direct sharing is unavailable on this browser — image downloaded instead.');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Error sharing image:', err);
        setErrorMsg('Could not open the share sheet on this device. Try Download PNG instead.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const previewScale = format === 'story' ? 0.37 : 0.48;
  const dims = FORMATS[format];

  const athleteName = data?.athlete
    ? (data.athlete.username || `${data.athlete.firstname || ''} ${data.athlete.lastname || ''}`.trim())
    : '';

  const toggleItems = [
    ...(athleteName ? [{ key: 'showName', label: `Athlete name (${athleteName})` }] : []),
    { key: 'showDistanceTime', label: 'Distance & hours' },
    { key: 'showCalories', label: 'Estimated calories' },
    { key: 'showElevation', label: 'Total elevation' },
    ...(data?.topSports?.length ? [{ key: 'showTopSport', label: 'Top sport' }] : []),
    { key: 'showVibe', label: 'Vibe badges' },
    ...(data?.yearOverYear ? [{ key: 'showYoY', label: `${data.year} vs ${data.year - 1} comparison` }] : []),
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="share-dialog-heading"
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
      className="setup-dialog fixed m-auto bg-zinc-900 border border-white/15 p-5 md:p-7 rounded-2xl max-w-2xl w-[calc(100%-1.5rem)] max-h-[92dvh] overflow-y-auto shadow-2xl text-left text-white"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 id="share-dialog-heading" className="text-xl md:text-2xl font-black tracking-tight">
          Customise &amp; Share Card
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="min-w-11 min-h-11 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          aria-label="Close share options"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Live Preview Column */}
        <div className="flex flex-col items-center">
          <div
            className="rounded-xl overflow-hidden border border-white/15 shadow-xl bg-black flex items-center justify-center"
            style={{
              width: `${Math.round(dims.width * previewScale)}px`,
              height: `${Math.round(dims.height * previewScale)}px`,
            }}
          >
            <div
              style={{
                width: `${dims.width}px`,
                height: `${dims.height}px`,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
              }}
              className="shrink-0"
            >
              <ShareCard data={data} traits={traits} format={format} themeKey={themeKey} options={options} />
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 text-xs text-gray-300 bg-white/5 border border-white/10 rounded-xl p-3 max-w-xs">
            <ShieldCheck size={16} className="text-brand-orange shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Preview shows everything included in your PNG. Location names, maps, and individual activities are never included.
            </p>
          </div>
        </div>

        {/* Controls Column */}
        <div className="space-y-5">
          {/* Format Picker */}
          <fieldset>
            <legend className="text-xs uppercase font-bold text-gray-300 tracking-wider mb-2">Card Size</legend>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(FORMATS).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  aria-pressed={format === fmt.id}
                  onClick={() => setFormat(fmt.id)}
                  className={clsx(
                    'min-h-11 px-3 py-2 rounded-xl text-sm font-bold border transition-colors',
                    format === fmt.id
                      ? 'bg-brand-orange text-white border-brand-orange'
                      : 'bg-white/5 text-gray-200 border-white/15 hover:bg-white/10'
                  )}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Colour Theme Picker */}
          <fieldset>
            <legend className="text-xs uppercase font-bold text-gray-300 tracking-wider mb-2">Colour Theme</legend>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(SHARE_THEMES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={themeKey === t.id}
                  onClick={() => setThemeKey(t.id)}
                  className={clsx(
                    'min-h-11 px-3 py-2 rounded-xl text-sm font-bold border flex items-center gap-2 transition-colors',
                    themeKey === t.id
                      ? 'border-white bg-white/15 text-white'
                      : 'border-white/15 bg-white/5 text-gray-200 hover:bg-white/10'
                  )}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: t.swatch }}
                    aria-hidden="true"
                  />
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Stat Toggles */}
          <fieldset>
            <legend className="text-xs uppercase font-bold text-gray-300 tracking-wider mb-2">Included Stats</legend>
            <div className="space-y-2">
              {toggleItems.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-3 text-sm text-gray-200 cursor-pointer min-h-9 px-2 rounded-lg hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    checked={options[item.key]}
                    onChange={() => toggleOption(item.key)}
                    className="w-4 h-4 accent-brand-orange rounded"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Status & Errors */}
          <div aria-live="polite" className="min-h-5 text-xs">
            {errorMsg && <p role="alert" className="text-red-400 font-semibold">{errorMsg}</p>}
            {!errorMsg && statusMsg && <p className="text-green-400 font-semibold">{statusMsg}</p>}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            {canNativeShareFiles && (
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={isGenerating}
                className="flex-1 min-h-11 px-4 py-2.5 bg-brand-orange text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-brand-orange/90 disabled:opacity-60 transition-colors"
              >
                <Share2 size={18} aria-hidden="true" />
                {isGenerating ? 'Preparing...' : 'Share'}
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              disabled={isGenerating}
              className={clsx(
                'flex-1 min-h-11 px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-60 transition-colors',
                canNativeShareFiles
                  ? 'bg-white/15 text-white hover:bg-white/25'
                  : 'bg-white text-black hover:bg-gray-100'
              )}
            >
              <Download size={18} aria-hidden="true" />
              {isGenerating ? 'Generating...' : 'Download PNG'}
            </button>
          </div>
        </div>
      </div>

      {/* Offscreen Unscaled Export Node */}
      {isOpen && (
        <div
          aria-hidden="true"
          style={{ position: 'fixed', left: '-10000px', top: 0, pointerEvents: 'none' }}
        >
          <div ref={exportRef}>
            <ShareCard data={data} traits={traits} format={format} themeKey={themeKey} options={options} />
          </div>
        </div>
      )}
    </dialog>
  );
};

ShareDialog.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  data: PropTypes.object.isRequired,
  traits: PropTypes.object,
  storyThemeBg: PropTypes.string,
};

export default ShareDialog;
