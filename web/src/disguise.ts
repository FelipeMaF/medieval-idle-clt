import { useCallback, useEffect, useState } from 'react';
import { local, session, DEMO } from './storage.ts';
import { SKILLS, type CraftSkillId, type GatherSkillId, type PericiaId, type SpecId } from '@codex/core';

/** As duas "peles" leem o mesmo estado e a mesma navegação; trocar de pele não recarrega nada. */
export type Skin = 'art' | 'docs';

export type Page =
  | { name: 'habilidades'; skill: GatherSkillId }
  | { name: 'producao'; skill: CraftSkillId }
  | { name: 'cacada'; spec: SpecId }
  | { name: 'inventario' }
  | { name: 'equipamento'; /** Peça a destacar na mochila (vindo do Ir de uma missão). */ focus?: string }
  | { name: 'mercado' }
  | { name: 'missoes' }
  | { name: 'fazenda' }
  | { name: 'dungeons' }
  | { name: 'pericias'; skill: PericiaId }
  | { name: 'config' };

export interface Prefs {
  /** Sempre abrir no modo docs. */
  alwaysDocs: boolean;
  /** Trocar para docs quando o app vai para segundo plano (foto da tela de apps recentes). */
  hideOnLeave: boolean;
  /** Teste de estilo: cena 2D animada da vila no topo do modo jogo. */
  villageScene: boolean;
  /** Tema escuro no modo docs (e nas telas com visual de docs: escolha do modo e entrada). */
  docsDark: boolean;
  /** Música de fundo do modo jogo. */
  music: boolean;
  /** Volume da música, de 0 a 100. */
  musicVolume: number;
  /** Faixa atual (id em audio/tracks.ts). */
  musicTrack: string;
  /** Repete a faixa em vez de passar para a próxima. */
  musicRepeat: boolean;
  /** Continua com a aba escondida: a pessoa ouve enquanto trabalha em outra janela. */
  musicBackground: boolean;
  /** Toca também no modo docs. */
  musicDocs: boolean;
  /** Efeitos sonoros das atividades, no ritmo da cena (só no modo jogo). */
  sfx: boolean;
  /** Volume dos efeitos, de 0 a 100. */
  sfxVolume: number;
  /** O que estava ligado quando a pessoa usou o mudo geral. */
  muteBack?: { music: boolean; sfx: boolean };
}

/** Celular ou tablet (toque, sem mouse): lá não há modo docs (decisão do Felipe, 13/12). */
export const MOBILE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse) and (hover: none)').matches;

const PREFS_KEY = 'codex.prefs';
const SKIN_KEY = 'codex.skin';

/** Padrões: nada do disfarce ligado sozinho; a pessoa decide em Configurações (pedido do Felipe, 13/12). */
const DEFAULT_PREFS: Prefs = { alwaysDocs: false, hideOnLeave: false, villageScene: DEMO, docsDark: false, music: true, musicVolume: 50, musicTrack: 'old-tower-inn', musicRepeat: false, musicBackground: !MOBILE, musicDocs: false, sfx: true, sfxVolume: 40 };

export function loadPrefs(): Prefs {
  try {
    const saved = JSON.parse(local.getItem(PREFS_KEY) ?? '{}');
    // Preferências salvas antes de 13/12 traziam "trocar ao sair" ligado por padrão: volta a desligado uma vez.
    if (saved.v !== 2) delete saved.hideOnLeave;
    return { ...DEFAULT_PREFS, ...saved };
  } catch { return { ...DEFAULT_PREFS }; }
}

/** O ícone do jogo é o public/favicon.svg, já apontado no index.html. */
const DOCS_FAVICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#2f5bea"/><path d="M9 10h14M9 16h14M9 22h9" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');

export function pageTitle(page: Page, skin: Skin): string {
  if (skin === 'art') {
    if (page.name === 'habilidades' || page.name === 'producao') return SKILLS[page.skill].name;
    if (page.name === 'cacada') return 'Caçada';
    if (page.name === 'inventario') return 'Inventário';
    if (page.name === 'equipamento') return 'Equipamento';
    if (page.name === 'mercado') return 'Mercado';
    if (page.name === 'missoes') return 'Missões';
    if (page.name === 'fazenda') return 'Fazenda';
    if (page.name === 'dungeons') return 'Dungeons';
    if (page.name === 'pericias') return `Perícias: ${SKILLS[page.skill].name}`;
    return 'Configurações';
  }
  if (page.name === 'habilidades' || page.name === 'producao') return SKILLS[page.skill].docsName;
  if (page.name === 'cacada') return SKILLS[page.spec].docsName;
  if (page.name === 'inventario') return 'Dependências';
  if (page.name === 'equipamento') return 'Runtime e drivers';
  if (page.name === 'mercado') return 'Registro de pacotes';
  if (page.name === 'missoes') return 'Roadmap e tickets';
  if (page.name === 'fazenda') return 'Infraestrutura';
  if (page.name === 'dungeons') return 'Ambientes de staging';
  if (page.name === 'pericias') return SKILLS[page.skill].docsName;
  return 'Configuração';
}

function pagePath(page: Page, skin: Skin): string {
  const base = skin === 'docs' ? '/docs' : '/jogo';
  if (page.name === 'habilidades' || page.name === 'producao') return `${base}/modulos/${SKILLS[page.skill].docsName}`;
  if (page.name === 'cacada') return `${base}/workers/${SKILLS[page.spec].docsName}`;
  if (page.name === 'inventario') return `${base}/dependencias`;
  if (page.name === 'equipamento') return `${base}/runtime`;
  if (page.name === 'mercado') return `${base}/registro`;
  if (page.name === 'missoes') return `${base}/roadmap`;
  if (page.name === 'fazenda') return `${base}/infra`;
  if (page.name === 'dungeons') return `${base}/staging`;
  if (page.name === 'pericias') return `${base}/plugins/${SKILLS[page.skill].docsName}`;
  return `${base}/configuracao`;
}

export function pageFromPath(path: string): Page {
  const [, , section, slug] = path.split('/');
  const skill = Object.values(SKILLS).find((s) => s.docsName === slug);
  if (section === 'modulos' && skill?.kind === 'coleta') return { name: 'habilidades', skill: skill.id as GatherSkillId };
  if (section === 'modulos' && skill?.kind === 'producao') return { name: 'producao', skill: skill.id as CraftSkillId };
  if (section === 'workers' && skill?.kind === 'especializacao') return { name: 'cacada', spec: skill.id as SpecId };
  if (section === 'dependencias') return { name: 'inventario' };
  if (section === 'runtime') return { name: 'equipamento' };
  if (section === 'registro') return { name: 'mercado' };
  if (section === 'roadmap') return { name: 'missoes' };
  if (section === 'infra') return { name: 'fazenda' };
  if (section === 'staging') return { name: 'dungeons' };
  if (section === 'plugins' && skill?.kind === 'pericia') return { name: 'pericias', skill: skill.id as PericiaId };
  if (section === 'configuracao') return { name: 'config' };
  return { name: 'habilidades', skill: 'mineracao' };
}

/** Título da aba, ícone e endereço mudam junto com a pele. */
function applyChrome(skin: Skin, page: Page) {
  document.title = skin === 'docs' ? `${pageTitle(page, skin)} · Codex Docs` : `${pageTitle(page, skin)} · Medieval Idle CLT`;
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link) {
    link.dataset.game ??= link.href;
    link.href = skin === 'docs' ? DOCS_FAVICON : link.dataset.game;
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', skin === 'docs' ? '#ffffff' : '#1b140c');
  document.documentElement.dataset.skin = skin;
  const path = pagePath(page, skin);
  if (!DEMO && location.pathname !== path) { try { history.replaceState(null, '', path); } catch { /* iframe */ } }
}

export function useDisguise() {
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const [skin, setSkinState] = useState<Skin>(() => {
    if (MOBILE) return 'art';
    if (prefs.alwaysDocs || location.pathname.startsWith('/docs')) return 'docs';
    return (session.getItem(SKIN_KEY) as Skin | null) ?? 'art';
  });
  const [page, setPage] = useState<Page>(() => pageFromPath(location.pathname));
  // Ao abrir numa janela nova, pergunta o modo (pedido do Felipe, 13/12). Não pergunta no celular (sem docs),
  // com "Sempre abrir no modo docs" ligado, nem ao recarregar a mesma aba (a escolha fica na sessão da aba).
  const [chosen, setChosen] = useState<boolean>(() => MOBILE || prefs.alwaysDocs || session.getItem(SKIN_KEY) !== null);
  const choose = useCallback((s: Skin) => { setSkinState(s); session.setItem(SKIN_KEY, s); setChosen(true); }, []);

  const setSkin = useCallback((s: Skin) => { if (MOBILE) return; setSkinState(s); session.setItem(SKIN_KEY, s); }, []);
  const toggle = useCallback(() => setSkinState((s) => {
    if (MOBILE) return 'art';
    const next = s === 'art' ? 'docs' : 'art';
    session.setItem(SKIN_KEY, next);
    return next;
  }), []);

  const setPrefs = useCallback((p: Prefs) => { setPrefsState(p); local.setItem(PREFS_KEY, JSON.stringify({ ...p, v: 2 })); }, []);

  useEffect(() => applyChrome(skin, page), [skin, page]);
  useEffect(() => { document.documentElement.dataset.docsTheme = prefs.docsDark ? 'dark' : 'light'; }, [prefs.docsDark]);

  // Esc duas vezes (em até 400 ms) troca nos dois sentidos.
  useEffect(() => {
    let last = -Infinity;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const t = performance.now();
      if (t - last < 400) { if (chosen) toggle(); else choose('docs'); last = -Infinity; } else last = t;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, chosen, choose]);

  // Toque duplo com dois dedos (celular).
  useEffect(() => {
    let last = -Infinity;
    const onTouch = (e: TouchEvent) => {
      if (MOBILE || e.touches.length !== 2) return;
      const t = performance.now();
      if (t - last < 400) { toggle(); last = -Infinity; } else last = t;
    };
    window.addEventListener('touchstart', onTouch, { passive: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, [toggle]);

  // Ao ir para segundo plano, já vira docs (a foto da tela de apps recentes sai como documentação).
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden' && prefs.hideOnLeave && !MOBILE) { setSkin('docs'); setChosen(true); } };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [prefs.hideOnLeave, setSkin]);

  return { skin, setSkin, toggle, page, setPage, prefs, setPrefs, chosen, choose };
}
