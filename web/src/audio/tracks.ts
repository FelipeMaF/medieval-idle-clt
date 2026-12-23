import bardsTale from './faixas/bards-tale.mp3';
import exploration from './faixas/exploration.mp3';
import harvestSeason from './faixas/harvest-season.mp3';
import kingsFeast from './faixas/kings-feast.mp3';
import marketDay from './faixas/market-day.mp3';
import minstrelDance from './faixas/minstrel-dance.mp3';
import oldTowerInn from './faixas/old-tower-inn.mp3';
import rejoicing from './faixas/rejoicing.mp3';

export interface Track {
  id: string;
  name: string;
  url: string;
  /** Duração exata do trecho que repete, em segundos. Sem ela, é uma faixa inteira que toca uma vez. */
  loop?: number;
}

/** Amostras do loop original (44,1 kHz) em segundos. */
const samples = (n: number) => n / 44100;

/** Ordem em que tocam. Origem, licença e preparo de cada arquivo em CREDITOS.md. */
export const TRACKS: Track[] = [
  { id: 'old-tower-inn', name: 'A Estalagem da Velha Torre', url: oldTowerInn, loop: samples(2202856) },
  { id: 'kings-feast', name: 'Banquete do Rei', url: kingsFeast, loop: samples(3561060) },
  { id: 'exploration', name: 'Exploração', url: exploration },
  { id: 'bards-tale', name: 'O Conto do Bardo', url: bardsTale, loop: samples(2545887) },
  { id: 'market-day', name: 'Dia de Feira', url: marketDay, loop: samples(2860541) },
  { id: 'harvest-season', name: 'Tempo de Colheita', url: harvestSeason },
  { id: 'minstrel-dance', name: 'Dança do Menestrel', url: minstrelDance, loop: samples(2483170) },
  { id: 'rejoicing', name: 'Celebração', url: rejoicing, loop: samples(1843200) },
];

/** Faixa salva que não existe mais vira a primeira. */
export const trackById = (id: string): Track => TRACKS.find((t) => t.id === id) ?? TRACKS[0];

/** Faixa vizinha na lista, dando a volta nas pontas. */
export function stepTrack(id: string, by: 1 | -1): string {
  const i = TRACKS.indexOf(trackById(id));
  return TRACKS[(i + by + TRACKS.length) % TRACKS.length].id;
}

/** Quanto um loop curto toca antes de passar para o próximo: voltas inteiras, no mínimo 2 min 30 s. */
export const playSeconds = (t: Track) => t.loop ? Math.ceil(150 / t.loop) * t.loop : Infinity;
