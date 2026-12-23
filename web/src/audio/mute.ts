import type { Prefs } from '../disguise.ts';

/** Há algum som ligado: música ou efeitos. */
export const soundOn = (p: Prefs): boolean => p.music || p.sfx;

/** Mudo geral. Guarda o que estava ligado, para voltar igual. */
export function toggleMute(p: Prefs): Prefs {
  if (soundOn(p)) return { ...p, music: false, sfx: false, muteBack: { music: p.music, sfx: p.sfx } };
  return { ...p, ...(p.muteBack ?? { music: true, sfx: true }) };
}
