import { describe, expect, it } from 'vitest';
import { soundOn, toggleMute } from '../src/audio/mute.ts';
import { loadPrefs } from '../src/disguise.ts';

describe('mudo geral', () => {
  it('cala música e efeitos juntos e volta como estava', () => {
    for (const [music, sfx] of [[true, true], [true, false], [false, true]]) {
      const p = { ...loadPrefs(), music, sfx };
      const muted = toggleMute(p);
      expect(soundOn(muted)).toBe(false);
      expect(toggleMute(muted)).toMatchObject({ music, sfx });
    }
  });
  it('com os dois desligados à mão, liga os dois', () => {
    expect(toggleMute({ ...loadPrefs(), music: false, sfx: false })).toMatchObject({ music: true, sfx: true });
  });
});
