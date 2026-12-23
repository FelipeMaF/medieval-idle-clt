import { describe, expect, it } from 'vitest';
import { gainFor } from '../src/audio/music.ts';
import { playSeconds, stepTrack, TRACKS, trackById } from '../src/audio/tracks.ts';

describe('música', () => {
  it('volume: zero é silêncio, cresce com o controle e nunca passa do teto', () => {
    expect(gainFor(0)).toBe(0);
    expect(gainFor(50)).toBeGreaterThan(gainFor(20));
    expect(gainFor(500)).toBe(gainFor(100));
    expect(gainFor(-5)).toBe(0);
  });

  it('pular passa por todas e dá a volta; voltar desfaz', () => {
    let id = TRACKS[0].id;
    const seen = new Set<string>();
    for (let i = 0; i < TRACKS.length; i++) { seen.add(id); expect(stepTrack(stepTrack(id, 1), -1)).toBe(id); id = stepTrack(id, 1); }
    expect(seen.size).toBe(TRACKS.length);
    expect(id).toBe(TRACKS[0].id);
  });

  it('faixa salva que não existe mais cai na primeira', () => expect(trackById('sumiu')).toBe(TRACKS[0]));

  it('loop troca só em volta inteira, entre 2,5 e 4 minutos', () => {
    for (const t of TRACKS.filter((x) => x.loop)) {
      expect(playSeconds(t)).toBeGreaterThanOrEqual(150);
      expect(playSeconds(t)).toBeLessThan(240);
      const laps = playSeconds(t) / t.loop!;
      expect(laps).toBeCloseTo(Math.round(laps));
    }
  });
});
