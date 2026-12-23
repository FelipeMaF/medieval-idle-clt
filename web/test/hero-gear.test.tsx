import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { GameScene, type WornGear } from '../src/art/Scene.tsx';
import { heldTool } from '../src/art/held.ts';
import { newGame } from '@codex/core';

const draw = (gear: WornGear) => renderToStaticMarkup(<GameScene scene="forja" tool="hammer" anim="swing" working={false} gear={gear} />);

describe('herói vestido pelo equipamento', () => {
  it('só o peitoral: veste o peitoral e mais nada (sem calça, botas nem capa)', () => {
    const svg = draw({ peitoral: { set: 'guerreiro', tier: 1 } });
    expect(svg).toContain('piece chest');
    expect(svg).not.toContain('piece boots');
    expect(svg).not.toContain('class="cape"');
    expect(svg).not.toContain('piece helm');
    // pernas continuam na cor da pele (sem calça) e a saia de palha aparece
    expect(svg).toContain('layer-skirt');
    expect(svg).toMatch(/layer-legs"><rect[^>]*fill="#e0b48a"/);
  });

  it('só as botas: desenha as botas, sem peitoral', () => {
    const svg = draw({ botas: { set: 'arqueiro', tier: 1 } });
    expect(svg).toContain('piece boots');
    expect(svg).not.toContain('piece chest');
  });
});

describe('o que o herói segura', () => {
  const T0 = 1_700_000_000_000;
  it.each([['mina', 'pickaxe', 'mineracao'], ['bosque', 'axe', 'corte'], ['lago', 'rod', 'pesca'], ['plantacao', 'hoe', 'agricultura']] as const)('coleta (%s): pedaço de pau sem ferramenta; com ela equipada, a ferramenta', (scene, tool, skill) => {
    const s = newGame(T0, 1);
    const held = heldTool(s, { scene, tool, anim: 'swing' });
    expect(held.tool).toBe('stick');
    expect(renderToStaticMarkup(<GameScene {...held} working />)).not.toContain('<g class="tool"></g>');
    s.gear[`ferramenta_${skill}`] = `ferramenta_${skill}_t1`;
    expect(heldTool(s, { scene, tool, anim: 'swing' }).tool).toBe(tool);
  });

  it('vila: sem arma não segura espada; com arma, segura a dela', () => {
    const s = newGame(T0, 1);
    expect(heldTool(s, { scene: 'vila', tool: 'sword', anim: 'swing' }).tool).toBeNull();
    s.gear.arma = 'arma_mago_t1';
    expect(heldTool(s, { scene: 'vila', tool: 'sword', anim: 'swing' }).tool).toBe('staff');
  });

  it('aljava só aparece com o arco, não com o peitoral do arqueiro', () => {
    const svg = renderToStaticMarkup(<GameScene scene="forja" tool="hammer" anim="swing" working={false} gear={{ peitoral: { set: 'arqueiro', tier: 1 } }} />);
    expect(svg).not.toContain('#e8e0cc');
  });
});
