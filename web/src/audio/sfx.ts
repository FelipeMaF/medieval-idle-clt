import { useEffect, type RefObject } from 'react';
import { clipsOf, clipUrl, upcoming, type Effect } from './effects.ts';

/**
 * Efeitos das atividades. O ritmo vem da própria animação da cena: a cada TICK, lê em que ponto ela está e
 * agenda no relógio do áudio os golpes que caem na próxima janela. Assim som e imagem não se afastam com o tempo.
 */
const TICK = 100;
const WINDOW = 260;
const LOOP_PAD = 0.5;
const MAX_GAIN = 1;

interface Clip { buffer: AudioBuffer; /** Segundos até o ataque: cada navegador deixa um silêncio diferente no começo do MP3. */ attack: number }

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const clips = new Map<string, Promise<Clip | null>>();
const ready = new Map<string, Clip>();

/** Primeiro ponto em que o som passa de 10% do pico. */
export function attackOf(samples: Float32Array, rate: number): number {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  const i = samples.findIndex((s) => Math.abs(s) > peak * 0.1);
  return Math.max(0, i) / rate;
}

function load(name: string) {
  if (clips.has(name)) return;
  const url = clipUrl(name);
  if (!url) return;
  clips.set(name, fetch(url)
    .then((r) => { if (!r.ok) throw new Error(`efeito: ${r.status}`); return r.arrayBuffer(); })
    .then((b) => ctx!.decodeAudioData(b))
    .then((buffer) => { const c = { buffer, attack: attackOf(buffer.getChannelData(0), buffer.sampleRate) }; ready.set(name, c); return c; })
    .catch(() => { clips.delete(name); return null; })); // sem internet: tenta de novo no próximo TICK
}

export interface SfxOptions { on: boolean; volume: number; effect: Effect | null }

/** Toca o efeito enquanto a cena dentro de `root` estiver animada e visível. */
export function useSfx(root: RefObject<Element | null>, { on, volume, effect }: SfxOptions) {
  useEffect(() => {
    if (ctx) master!.gain.setTargetAtTime(MAX_GAIN * (volume / 100) ** 2, ctx.currentTime, 0.05);
  }, [volume]);

  useEffect(() => {
    if (!on || !effect) return;
    const pending = new Set<AudioBufferSourceNode>();
    const done = new Set<string>();
    let bus: GainNode | null = null;
    let loop: AudioBufferSourceNode | null = null;

    const tick = () => {
      if (document.visibilityState !== 'visible') { void ctx?.suspend().catch(() => {}); return; }
      if (!ctx) {
        // Som só depois do primeiro toque na página.
        if (typeof AudioContext === 'undefined' || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
        ctx = new AudioContext({ latencyHint: 'interactive' });
        master = ctx.createGain();
        master.gain.value = MAX_GAIN * (volume / 100) ** 2;
        master.connect(ctx.destination);
      }
      if (ctx.state !== 'running') { void ctx.resume().catch(() => {}); return; }
      if (!bus) { bus = ctx.createGain(); bus.connect(master!); }
      clipsOf(effect).forEach(load);

      if (effect.loop && !loop && ready.has(effect.loop.clip)) {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, ctx.currentTime);
        g.gain.linearRampToValueAtTime(effect.loop.gain, ctx.currentTime + 0.4);
        loop = ctx.createBufferSource();
        loop.buffer = ready.get(effect.loop.clip)!.buffer;
        loop.loop = true;
        loop.loopStart = LOOP_PAD;
        loop.loopEnd = LOOP_PAD + effect.loop.seconds;
        loop.connect(g).connect(bus);
        loop.start(0, LOOP_PAD);
      }

      if (!effect.anim) return;
      const a = root.current?.getAnimations({ subtree: true }).find((x) => (x as CSSAnimation).animationName === effect.anim);
      if (!a || a.playState !== 'running' || a.currentTime === null) return;
      const t = a.effect!.getComputedTiming();
      // currentTime é o do último quadro desenhado: soma o que passou desde então.
      const stale = Math.max(0, performance.now() - Number(document.timeline.currentTime));
      const elapsed = Number(a.currentTime) - Number(t.delay ?? 0) + stale;
      const latency = ctx.outputLatency || ctx.baseLatency || 0;
      for (const u of upcoming(effect, elapsed, Number(t.duration), WINDOW)) {
        const key = `${u.beat}:${u.cycle}`;
        if (done.has(key)) continue;
        const beat = effect.beats[u.beat];
        const clip = ready.get(beat.clips[Math.floor(Math.random() * beat.clips.length)]);
        if (!clip) continue;
        const rate = 0.96 + Math.random() * 0.08;
        const when = ctx.currentTime + u.in / 1000 - latency - clip.attack / rate;
        done.add(key);
        if (when < ctx.currentTime - 0.03) continue; // tarde demais: melhor calar do que tocar fora do golpe
        if (done.size > 60) for (const k of [...done].slice(0, 30)) done.delete(k);
        const src = ctx.createBufferSource();
        const g = ctx.createGain();
        src.buffer = clip.buffer;
        src.playbackRate.value = rate;
        g.gain.value = (beat.gain ?? 1) * (0.85 + Math.random() * 0.15);
        src.connect(g).connect(bus);
        src.start(Math.max(0, when));
        pending.add(src);
        src.onended = () => pending.delete(src);
      }
    };

    tick();
    const timer = setInterval(tick, TICK);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      if (!bus || !ctx) return;
      // Parou ou trocou de atividade: some rápido, sem estalo, e cancela o que estava agendado.
      const end = ctx.currentTime + 0.08;
      bus.gain.setValueAtTime(1, ctx.currentTime);
      bus.gain.linearRampToValueAtTime(0, end);
      for (const s of pending) s.stop(end);
      loop?.stop(end);
    };
    // volume tem efeito próprio, acima: não reinicia os sons.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, effect, root]);
}
