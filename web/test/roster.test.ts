import { describe, expect, it } from 'vitest';
import { newGame } from '@codex/core';
import { mergeRemote, newCharacter, readChars, toSave } from '../src/roster.ts';
import { defaultLook } from '../src/art/looks.ts';

const hero = (id: string, createdAt = 1) => ({ id, name: id, race: 'elfo' as const, sex: 'feminino' as const, look: defaultLook('elfo', 'feminino'), createdAt });

describe('lista de personagens', () => {
  it('save antigo vira um personagem com aparência a escolher', () => {
    const old = newGame(1000);
    const chars = readChars(old)!;
    expect(chars).toHaveLength(1);
    expect(chars[0].hero?.unset).toBe(true);
    expect(chars[0].hero?.id).toBe(readChars(newGame(1000))![0].hero?.id); // mesmo id em qualquer aparelho
  });

  it('lê o formato novo e ignora o que não é save', () => {
    const a = newCharacter(hero('a'), 1); const b = newCharacter(hero('b'), 2);
    expect(readChars(toSave([a, b]))!.map((c) => c.hero!.id)).toEqual(['a', 'b']);
    expect(readChars({ roster: 1, chars: [a, { lixo: true }] })).toHaveLength(1);
    expect(readChars(null)).toBeNull();
  });

  it('save antigo vindo da nuvem troca só o personagem de mesmo início', () => {
    const a = newCharacter(hero('a'), 100); const b = newCharacter(hero('b'), 200);
    const legacy = newGame(100); legacy.silver = 999;
    const merged = mergeRemote(legacy, [a, b])!;
    expect(merged).toHaveLength(2);
    expect(merged[0].silver).toBe(999);
    expect(merged[0].hero!.id).toBe('a');
    expect(merged[1]).toBe(b);
  });

  it('save novo vindo da nuvem substitui a lista', () => {
    const a = newCharacter(hero('a'), 100);
    expect(mergeRemote(toSave([]), [a])).toEqual([]);
  });
});
