import { GEAR_ITEMS, type ItemDef } from './data.ts';

/**
 * Mercado de jogadores (simulado). Enquanto não há outros jogadores, a cada hora aparece um lote de
 * anúncios de equipamento forjado. O lote depende só da hora, então cliente e servidor geram o mesmo.
 */
export interface Listing { id: string; itemId: string; seller: string; price: number; expiresAt: number }

const HOUR = 3_600_000;
const SELLERS = ['Arkan', 'Lyra', 'Tobias', 'Mirela', 'Kaio', 'Brenna', 'Doran', 'Iza', 'Velkor', 'Nina'];
const PER_HOUR = 8;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tiers baixos aparecem mais: T1 40%, T2 28%, T3 18%, T4 10%, T5 4%. */
function pickTier(r: number): number {
  const w = [0.4, 0.68, 0.86, 0.96, 1];
  return w.findIndex((x) => r < x) + 1;
}

export function marketListings(now: number, bought: string[] = []): Listing[] {
  const hour = Math.floor(now / HOUR);
  const rand = rng(hour * 2654435761);
  const out: Listing[] = [];
  for (let i = 0; i < PER_HOUR; i++) {
    const tier = pickTier(rand());
    // A primeira ferramenta de cada coleta não é anunciada: ela abre a habilidade, então o jogador forja a dele.
    const pool = GEAR_ITEMS.filter((it: ItemDef) => it.tier === tier && !it.noNpcSell && !(it.toolFor && it.tier === 1));
    const item = pool[Math.floor(rand() * pool.length)];
    const price = Math.round(item.price * (2.5 + rand() * 2.5));
    const seller = SELLERS[Math.floor(rand() * SELLERS.length)];
    out.push({ id: `${hour}-${i}`, itemId: item.id, seller, price, expiresAt: (hour + 1) * HOUR });
  }
  return out.filter((l) => !bought.includes(l.id)).sort((a, b) => a.price - b.price);
}
