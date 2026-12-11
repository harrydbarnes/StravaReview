import { useEffect, useRef } from 'react';

const chords = [[50,57,64,66],[45,52,59,61],[47,54,61,62],[43,50,57,59]];

function note(ctx, midi, start, duration, level, wave = 'sine') {
  const voice = ctx.createOscillator();
  const envelope = ctx.createGain();
  voice.type = wave;
  voice.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(level, start + 0.025);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  voice.connect(envelope).connect(ctx.destination);
  voice.start(start);
  voice.stop(start + duration);
}

export default function useScore(index, length, playing) {
  const audio = useRef(null);
  const stage = useRef(0);
  const finale = index === length - 1;
  useEffect(() => { stage.current = index / Math.max(1,length-1); }, [index,length]);
  useEffect(() => () => { audio.current?.close(); audio.current = null; }, []);
  useEffect(() => {
    const ctx = audio.current;
    if (!ctx) return;
    if (!playing) {
      ctx.suspend().catch(() => {});
      return;
    }
    ctx.resume().catch(() => {});
    let beat = 0;
    let next = ctx.currentTime + 0.05;
    function schedule() {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.02;
      while (next < ctx.currentTime + 0.15) {
        const end = stage.current === 1;
        const chord = chords[end ? 0 : Math.floor(beat/8)%4];
        const step = beat%8;
        if (!step) chord.forEach(pitch => note(ctx,pitch,next,2.6,0.032));
        if (!end && step%2 === 0) note(ctx,chord[0]-12,next,0.38,0.085,'triangle');
        if (end || step === 2 || step === 5 || (stage.current > 0.35 && step%2)) {
          note(ctx,chord[[0,1,3,2,1,2,0,1][step]]+12,next,0.64,0.034);
        }
        next += 0.3125;
        beat++;
      }
    }
    schedule();
    const timer = setInterval(schedule,80);
    const finish = finale ? setTimeout(() => clearInterval(timer), 4800) : null;
    return () => { clearInterval(timer); clearTimeout(finish); };
  },[playing,finale]);
  return () => {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || audio.current) return;
    try {
      const ctx = new Context();
      if (!ctx.createOscillator) return;
      audio.current = ctx;
      ctx.resume().catch(() => {});
    } catch { /* Story playback also works without audio. */ }
  };
}
