import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_EFFECTS, clipsOf, clipUrl, effectFor, upcoming } from '../src/audio/effects.ts';
import { attackOf } from '../src/audio/sfx.ts';

const css = readFileSync(new URL('../src/art/art.css', import.meta.url), 'utf8');

describe('efeitos sonoros', () => {
  it('todo efeito usa arquivos e animações que existem', () => {
    for (const e of ALL_EFFECTS) {
      for (const c of clipsOf(e)) expect(clipUrl(c), c).toBeTruthy();
      if (e.anim) expect(css, e.anim).toContain(`@keyframes ${e.anim} `);
      for (const b of e.beats) { expect(b.at).toBeGreaterThanOrEqual(0); expect(b.at).toBeLessThan(1); }
    }
  });
  it('a picareta soa em 55% de cada ciclo', () => {
    const e = effectFor('mina', 'pickaxe')!;
    expect(upcoming(e, 400, 1000, 260)).toEqual([{ in: 150, beat: 0, cycle: 0 }].map((x) => ({ ...x, in: expect.closeTo(150) })));
    expect(upcoming(e, 600, 1000, 260)).toEqual([]);
    expect(upcoming(e, 7500, 1000, 260)[0]).toMatchObject({ cycle: 7, in: expect.closeTo(50) });
  });
  it('serra conta ida e volta como um movimento; "every" pula ciclos', () => {
    expect(upcoming(effectFor('serraria', 'saw')!, 0, 550, 1100).map((u) => Math.round(u.in))).toEqual([154, 704]);
    expect(upcoming(effectFor('p-placa', null)!, 0, 2200, 6600 * 2).map((u) => u.cycle)).toEqual([0, 3]);
  });
  it('acha o ataque depois do silêncio do MP3', () => expect(attackOf(new Float32Array([0, 0.01, 0, 1, 0.5]), 10)).toBeCloseTo(0.3));
});
