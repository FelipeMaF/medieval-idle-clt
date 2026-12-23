import { useEffect, useRef, useState } from 'react';
import { MOBILE, type Prefs } from '../disguise.ts';
import { soundOn, toggleMute } from './mute.ts';
import { stepTrack, TRACKS, trackById } from './tracks.ts';

interface MusicProps { prefs: Prefs; setPrefs: (p: Prefs) => void }

/** Controles completos da música: usados no painel do topo e em Configurações. */
export function MusicControls({ prefs, setPrefs }: MusicProps) {
  const set = (patch: Partial<Prefs>) => setPrefs({ ...prefs, ...patch });
  const current = trackById(prefs.musicTrack);
  // Escolher ou pular uma faixa com a música desligada também liga.
  const pick = (id: string) => set({ musicTrack: id, music: true });
  return (
    <div className="music">
      <div className="music-now">
        <button type="button" onClick={() => pick(stepTrack(current.id, -1))} title="Música anterior" aria-label="Música anterior">⏮</button>
        <button type="button" className="main" onClick={() => set({ music: !prefs.music })} title={prefs.music ? 'Pausar' : 'Tocar'} aria-label={prefs.music ? 'Pausar' : 'Tocar'}>{prefs.music ? '⏸' : '▶'}</button>
        <button type="button" onClick={() => pick(stepTrack(current.id, 1))} title="Próxima música" aria-label="Próxima música">⏭</button>
        <label className="music-vol">🔊 <input type="range" min={0} max={100} step={5} value={prefs.musicVolume} onChange={(e) => set({ musicVolume: Number(e.target.value) })} aria-label="Volume da música" /></label>
      </div>
      <ul className="music-list">
        {TRACKS.map((t) => (
          <li key={t.id}>
            <button type="button" className={t.id === current.id ? 'on' : ''} aria-current={t.id === current.id} onClick={() => pick(t.id)}>
              <span aria-hidden="true">{t.id === current.id && prefs.music ? '♪' : ''}</span>{t.name}
            </button>
          </li>
        ))}
      </ul>
      <label className="check"><input type="checkbox" checked={prefs.musicRepeat} onChange={(e) => set({ musicRepeat: e.target.checked })} /> Repetir só esta música</label>
      {!MOBILE && <label className="check"><input type="checkbox" checked={prefs.musicBackground} onChange={(e) => set({ musicBackground: e.target.checked })} /> Continuar tocando em outra aba ou janela</label>}
      {!MOBILE && <label className="check"><input type="checkbox" checked={prefs.musicDocs} onChange={(e) => set({ musicDocs: e.target.checked })} /> Tocar também no modo docs</label>}
    </div>
  );
}

/** Liga e desliga só os efeitos. Desligado, o martelo aparece riscado. */
function SfxButton({ prefs, setPrefs, className = '' }: MusicProps & { className?: string }) {
  const label = prefs.sfx ? 'Desligar efeitos sonoros' : 'Ligar efeitos sonoros';
  return <button type="button" className={`${className} sfx-btn${prefs.sfx ? '' : ' off'}`} aria-pressed={prefs.sfx} aria-label="Efeitos sonoros" title={label} onClick={() => setPrefs({ ...prefs, sfx: !prefs.sfx })}>🔨</button>;
}

/** Efeitos das atividades: volume separado da música. */
export function SfxControls({ prefs, setPrefs }: MusicProps) {
  return (
    <div className="music sfx">
      <div className="music-now">
        <SfxButton prefs={prefs} setPrefs={setPrefs} />
        <label className="music-vol">Efeitos <input type="range" min={0} max={100} step={5} value={prefs.sfxVolume} disabled={!prefs.sfx} onChange={(e) => setPrefs({ ...prefs, sfxVolume: Number(e.target.value) })} aria-label="Volume dos efeitos" /></label>
      </div>
      {!prefs.villageScene && <p className="muted small">Os efeitos acompanham a cena animada: ligue a cena para ouvir.</p>}
    </div>
  );
}

/** Botões do topo. No celular cabe só o 🎵, que abre tudo. */
export function MusicButtons({ prefs, setPrefs }: MusicProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  return (
    <div className="music-top" ref={box}>
      <button className="art-disguise hide-sm" role="switch" aria-checked={soundOn(prefs)} aria-label="Som do jogo" onClick={() => setPrefs(toggleMute(prefs))} title={soundOn(prefs) ? 'Mudo: música e efeitos' : 'Ligar o som'}>{soundOn(prefs) ? '🔊' : '🔇'}</button>
      <SfxButton prefs={prefs} setPrefs={setPrefs} className="art-disguise hide-sm" />
      <button className="art-disguise hide-sm" onClick={() => setPrefs({ ...prefs, music: true, musicTrack: stepTrack(prefs.musicTrack, 1) })} title="Pular música" aria-label="Pular música">⏭</button>
      <button className="art-disguise" onClick={() => setOpen((o) => !o)} title="Músicas e efeitos" aria-label="Músicas e efeitos" aria-expanded={open}>🎵</button>
      {open && <div className="music-pop"><button type="button" className="mute-all" onClick={() => setPrefs(toggleMute(prefs))}>{soundOn(prefs) ? '🔇 Silenciar tudo' : '🔊 Ligar o som'}</button><SfxControls prefs={prefs} setPrefs={setPrefs} /><MusicControls prefs={prefs} setPrefs={setPrefs} /></div>}
    </div>
  );
}
