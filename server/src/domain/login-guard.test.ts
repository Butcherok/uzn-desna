import { describe, expect, it } from 'vitest';
import { LoginGuard, retryMessage } from './login-guard.js';

const H = 60 * 60 * 1000;

describe('LoginGuard (TZ 8.1, item 6; decision 072)', () => {
  it('locks a login after max failures for the rest of the window', () => {
    const g = new LoginGuard(3, H);
    expect(g.fail('anna', 0)).toBe(false);
    expect(g.fail('anna', 10)).toBe(false);
    expect(g.lockedFor('anna', 20)).toBe(0);
    expect(g.fail('anna', 20)).toBe(true);
    expect(g.lockedFor('anna', 30)).toBe(H - 30);
    expect(g.lockedFor('olha', 30)).toBe(0);
  });

  it('reports reaching the limit once, then opens after the window', () => {
    const g = new LoginGuard(2, H);
    g.fail('anna', 0);
    expect(g.fail('anna', 1)).toBe(true);
    expect(g.fail('anna', 2)).toBe(false);
    expect(g.lockedFor('anna', H - 1)).toBe(1);
    expect(g.lockedFor('anna', H)).toBe(0);
    expect(g.fail('anna', H)).toBe(false);
  });

  it('keeps at most maxKeys logins, dropping expired then oldest', () => {
    const g = new LoginGuard(30, H, 3);
    g.fail('a', 0);
    g.fail('b', H / 2);
    g.fail('c', H / 2);
    g.fail('d', H); // «a» истёк — выбрасывается он
    expect(g.size).toBe(3);
    g.fail('e', H + 1); // истёкших нет — выбрасывается самый старый «b»
    expect(g.size).toBe(3);
    g.fail('b', H + 2);
    expect(g.size).toBe(3);
  });

  it('formats the retry message like the general limit', () => {
    expect(retryMessage(30_000)).toBe('Занадто багато спроб. Спробуйте за хвилину');
    expect(retryMessage(H)).toBe('Занадто багато спроб. Спробуйте за 60 хв');
  });
});
