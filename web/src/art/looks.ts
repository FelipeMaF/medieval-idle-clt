import type { HeroLook, RaceId, Sex } from '@codex/core';

/** Opções do editor de personagem. Ids ficam no save; nomes só na tela. */
export interface LookOption { id: string; name: string }
const o = (pairs: [string, string][]): LookOption[] => pairs.map(([id, name]) => ({ id, name }));

export const HAIR = o([['careca', 'Careca'], ['curto', 'Curto'], ['franja', 'Franja'], ['espetado', 'Espetado'], ['moicano', 'Moicano'], ['longo', 'Longo'], ['rabo', 'Rabo de cavalo'], ['coque', 'Coque'], ['trancas', 'Tranças'], ['cacheado', 'Cacheado']]);
export const EYES = o([['amendoado', 'Amendoado'], ['redondo', 'Redondo'], ['estreito', 'Estreito'], ['pesado', 'Pálpebra pesada'], ['felino', 'Felino'], ['brilhante', 'Brilhante']]);
export const BROWS = o([['fino', 'Fina'], ['reto', 'Reta'], ['grosso', 'Grossa'], ['arqueado', 'Arqueada'], ['bravo', 'Brava'], ['nenhuma', 'Nenhuma']]);
export const NOSES = o([['reto', 'Reto'], ['pequeno', 'Pequeno'], ['largo', 'Largo'], ['adunco', 'Adunco'], ['arrebitado', 'Arrebitado'], ['focinho', 'Focinho']]);
export const MOUTHS = o([['neutro', 'Neutra'], ['sorriso', 'Sorriso'], ['serio', 'Séria'], ['torto', 'Sorriso torto'], ['cheio', 'Lábios cheios'], ['aberto', 'Risada']]);
export const BEARDS = o([['nenhuma', 'Sem barba'], ['porfazer', 'Por fazer'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque'], ['cheia', 'Cheia'], ['longa', 'Longa'], ['trancada', 'Trançada']]);
export const MARKS = o([['nenhuma', 'Nenhuma'], ['sardas', 'Sardas'], ['sinal', 'Pinta'], ['pintura', 'Pintura de guerra'], ['tatuagem', 'Tatuagem'], ['runas', 'Runas'], ['manchas', 'Manchas claras']]);
export const SCARS = o([['nenhuma', 'Nenhuma'], ['olho', 'No olho'], ['bochecha', 'Na bochecha'], ['testa', 'Na testa'], ['labio', 'No lábio'], ['garras', 'Garras'], ['queixo', 'No queixo']]);

/** Traço próprio de cada raça (orelhas, presas, chifres). Raça sem traço: lista vazia. */
export const FEATURES: Record<RaceId, LookOption[]> = {
  humano: [],
  elfo: o([['longas', 'Orelhas longas'], ['curtas', 'Orelhas curtas']]),
  anao: [],
  orc: o([['pequenas', 'Presas pequenas'], ['grandes', 'Presas grandes'], ['nenhuma', 'Sem presas']]),
  pequenino: [],
  draconiano: o([['curvos', 'Chifres curvos'], ['retos', 'Chifres retos'], ['crista', 'Crista']]),
  infernal: o([['curtos', 'Chifres curtos'], ['curvos', 'Chifres curvos'], ['carneiro', 'Chifres de carneiro']]),
  felino: o([['pontudas', 'Orelhas pontudas'], ['tufos', 'Orelhas com tufos'], ['redondas', 'Orelhas redondas']]),
};

const HUMAN_SKINS = ['#f6d7c3', '#eec1a0', '#e0ac85', '#c98e62', '#a86f48', '#8a5534', '#6b3f26', '#4a2c1b'];
/** Tons de pele (ou escamas, ou pelo) por raça. */
export const SKINS: Record<RaceId, string[]> = {
  humano: HUMAN_SKINS,
  elfo: ['#f7e3d6', '#ecc9ad', '#d9a982', '#a8774f', '#6e4a33', '#d8c9e6', '#b9c7d9', '#8a7fa8'],
  anao: HUMAN_SKINS,
  orc: ['#8aa06a', '#7c9a4e', '#6a8a3e', '#58753a', '#5f6f52', '#7a6a50', '#9a8f7a', '#6f8a8a'],
  pequenino: HUMAN_SKINS,
  draconiano: ['#b33a2e', '#c47a2c', '#c9a43a', '#3f7a45', '#2f5f8f', '#d9d5cc', '#3a3a3a', '#7a4a9a'],
  infernal: ['#b8463e', '#8e2f3a', '#6a3f7a', '#9a5a8e', '#4f5d8f', '#c98e62', '#a86f48', '#7a7f8a'],
  felino: ['#d88a3a', '#b0743a', '#c9a46a', '#efe4d0', '#9a9a9a', '#4a4a4a', '#6b4a2b', '#e8c08a'],
};
export const HAIR_COLORS = ['#1d1611', '#3b2516', '#6b4524', '#a0652b', '#c9a15a', '#e8d39a', '#b5442a', '#d9d4cc', '#8a8f96', '#2e4a8a', '#3e7a5a', '#7a2a6a', '#e07aa8'];
export const EYE_COLORS = ['#5a3a1e', '#8a5a2a', '#2e6a9a', '#3e7a3a', '#8a8a3a', '#7a7a8a', '#b0342a', '#d9a441', '#7a3a9a', '#2ad9d0'];
export const MARK_COLORS = ['#b0342a', '#2e4a8a', '#e8e0cc', '#1d1611', '#3e7a3a', '#d9a441', '#7a3a9a'];

/** Raças sem cabelo/barba de verdade: o editor ainda deixa escolher, mas começa sem. */
const SCALY: RaceId[] = ['draconiano'];

export function defaultLook(race: RaceId, sex: Sex): HeroLook {
  const fem = sex === 'feminino';
  const skins = SKINS[race];
  return {
    skin: skins[race === 'humano' || race === 'anao' || race === 'pequenino' ? 2 : 1],
    hair: SCALY.includes(race) ? 'careca' : fem ? (race === 'anao' ? 'trancas' : 'longo') : race === 'orc' ? 'moicano' : 'curto',
    hairColor: race === 'elfo' ? HAIR_COLORS[5] : race === 'infernal' ? HAIR_COLORS[0] : race === 'felino' ? HAIR_COLORS[3] : HAIR_COLORS[1],
    eyes: race === 'felino' || race === 'draconiano' ? 'felino' : race === 'infernal' ? 'brilhante' : 'amendoado',
    eyeColor: race === 'infernal' ? EYE_COLORS[7] : race === 'draconiano' ? EYE_COLORS[7] : race === 'elfo' ? EYE_COLORS[3] : EYE_COLORS[0],
    brows: fem ? 'fino' : race === 'orc' || race === 'anao' ? 'grosso' : 'reto',
    nose: race === 'orc' || race === 'felino' ? 'focinho' : fem ? 'pequeno' : race === 'anao' ? 'largo' : 'reto',
    mouth: race === 'pequenino' ? 'sorriso' : fem ? 'cheio' : 'neutro',
    beard: fem || SCALY.includes(race) || race === 'elfo' || race === 'felino' ? 'nenhuma' : race === 'anao' ? 'trancada' : race === 'orc' ? 'porfazer' : 'nenhuma',
    marks: race === 'orc' ? 'pintura' : race === 'pequenino' ? 'sardas' : 'nenhuma',
    markColor: MARK_COLORS[0],
    scar: 'nenhuma',
    feature: FEATURES[race][0]?.id ?? '',
  };
}

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

export function randomLook(race: RaceId, sex: Sex): HeroLook {
  const fem = sex === 'feminino';
  const beardy = !fem && race !== 'elfo' && race !== 'draconiano' && race !== 'felino';
  return {
    skin: pick(SKINS[race]),
    hair: pick(HAIR).id,
    hairColor: pick(HAIR_COLORS),
    eyes: pick(EYES).id,
    eyeColor: pick(EYE_COLORS),
    brows: pick(BROWS.slice(0, 5)).id,
    nose: pick(NOSES).id,
    mouth: pick(MOUTHS).id,
    beard: beardy ? pick(BEARDS).id : race === 'anao' && Math.random() < 0.3 ? 'trancada' : 'nenhuma',
    marks: Math.random() < 0.5 ? 'nenhuma' : pick(MARKS).id,
    markColor: pick(MARK_COLORS),
    scar: Math.random() < 0.6 ? 'nenhuma' : pick(SCARS).id,
    feature: FEATURES[race].length ? pick(FEATURES[race]).id : '',
  };
}

/** Ao trocar de raça, a pele e o traço precisam existir na raça nova. */
export function fitLook(look: HeroLook, race: RaceId): HeroLook {
  const skins = SKINS[race];
  const feats = FEATURES[race];
  return {
    ...look,
    skin: skins.includes(look.skin) ? look.skin : skins[Math.min(2, skins.length - 1)],
    feature: feats.some((f) => f.id === look.feature) ? look.feature : feats[0]?.id ?? '',
  };
}

// ---------- cores ----------

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hex([r, g, b]: [number, number, number]): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
/** Mistura duas cores: t = 0 fica a, t = 1 fica b. */
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a); const y = rgb(b);
  return hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
export const darken = (c: string, t: number) => mix(c, '#000000', t);
export const lighten = (c: string, t: number) => mix(c, '#ffffff', t);
