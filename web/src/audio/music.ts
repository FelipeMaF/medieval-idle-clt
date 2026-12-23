import { useEffect, useRef } from 'react';
import { playSeconds, trackById, type Track } from './tracks.ts';

/**
 * Música de fundo. Os loops trazem uma sobra do próprio trecho antes e depois: assim a emenda não estala,
 * mesmo com o silêncio que cada navegador deixa nas pontas ao abrir um MP3.
 */
const LOOP_START = 0.5;
/** O volume 100% do jogador ainda é música de fundo. */
const MAX_GAIN = 0.6;
/** Segundos para uma faixa sumir: ao pular e quando troca sozinha. */
const SKIP_FADE = 0.25;
const END_FADE = 3;

/** O ouvido percebe volume em curva: ao quadrado, metade do controle soa perto da metade. */
export const gainFor = (volume: number) => MAX_GAIN * (Math.min(100, Math.max(0, volume)) / 100) ** 2;

export interface MusicOptions {
  on: boolean;
  volume: number;
  track: string;
  /** Fica na mesma faixa em vez de passar para a próxima. */
  repeat: boolean;
  /** Continua com a aba escondida. */
  background: boolean;
}

interface Playing { track: Track; src: AudioBufferSourceNode; gain: GainNode; startedAt: number }

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let playing: Playing | null = null;
let loadingId: string | null = null;
let opts: MusicOptions = { on: false, volume: 0, track: '', repeat: false, background: false };
let onEnd: () => void = () => {};

function fadeOut(p: Playing, seconds: number) {
  const now = ctx!.currentTime;
  p.gain.gain.setValueAtTime(1, now);
  p.gain.gain.linearRampToValueAtTime(0, now + seconds);
  p.src.onended = null;
  p.src.stop(now + seconds);
}

async function play(track: Track) {
  if (loadingId === track.id) return;
  loadingId = track.id;
  const c = ctx!;
  try {
    const res = await fetch(track.url);
    if (!res.ok) throw new Error(`música: ${res.status}`);
    const buffer = await c.decodeAudioData(await res.arrayBuffer());
    if (loadingId !== track.id) return; // pulou enquanto baixava
    if (playing) fadeOut(playing, SKIP_FADE);
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = buffer;
    src.connect(gain).connect(master!);
    if (track.loop) {
      src.loopStart = LOOP_START;
      src.loopEnd = LOOP_START + track.loop;
    }
    src.loop = !!track.loop || opts.repeat;
    src.onended = () => { playing = null; onEnd(); };
    src.start(0, track.loop ? LOOP_START : 0);
    playing = { track, src, gain, startedAt: c.currentTime };
    loadingId = null;
  } catch {
    // Sem internet a música só não toca; o próximo toque na tela tenta de novo.
    if (loadingId === track.id) loadingId = null;
  }
}

/** Deixa o som no estado pedido. Pausar guarda o ponto da música; voltar continua dali. */
function apply() {
  const audible = opts.on && (opts.background || document.visibilityState === 'visible');
  if (!audible) { void ctx?.suspend().catch(() => {}); return; }
  // Os navegadores só liberam som depois de um toque ou clique; até lá, espera o próximo.
  if (!ctx) {
    if (typeof AudioContext === 'undefined' || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  master!.gain.setTargetAtTime(gainFor(opts.volume), ctx.currentTime, 0.05);
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  const track = trackById(opts.track);
  if (playing?.track !== track) void play(track);
  else {
    loadingId = null; // voltou para a faixa que já toca: descarta a que estava baixando
    if (!track.loop) playing.src.loop = opts.repeat;
  }
}

/** Os loops não acabam sozinhos: depois de algumas voltas, some aos poucos e pede a próxima. */
function tick() {
  if (!playing || opts.repeat || ctx!.state !== 'running') return;
  if (ctx!.currentTime - playing.startedAt < playSeconds(playing.track)) return;
  fadeOut(playing, END_FADE);
  playing = null;
  onEnd();
}

/** Toca enquanto `on` for verdadeiro. `ended` deve escolher a próxima faixa. */
export function useMusic({ on, volume, track, repeat, background }: MusicOptions, ended: () => void) {
  const latest = useRef(ended);
  useEffect(() => { latest.current = ended; });
  useEffect(() => { opts = { on, volume, track, repeat, background }; apply(); }, [on, volume, track, repeat, background]);
  useEffect(() => {
    onEnd = () => latest.current();
    const events = ['click', 'touchend', 'keydown'] as const;
    for (const e of events) window.addEventListener(e, apply, { passive: true });
    document.addEventListener('visibilitychange', apply);
    const timer = setInterval(tick, 1000);
    return () => {
      for (const e of events) window.removeEventListener(e, apply);
      document.removeEventListener('visibilitychange', apply);
      clearInterval(timer);
      opts = { ...opts, on: false };
      apply();
    };
  }, []);
}
