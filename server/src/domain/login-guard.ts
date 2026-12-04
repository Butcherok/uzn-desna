/**
 * Предел неудачных входов на логин с любых адресов (ТЗ 8.1, п. 6; отчёт 17,
 * Б5; решение 072).
 *
 * Предел `LOGIN_RATE` считает пару «логин + адрес»: перебор пароля с многих
 * адресов он не останавливает. Здесь считаются неудачные попытки на логин без
 * адреса. Окно фиксированное: от первой неудачи на час. Успешный вход счётчик
 * не сбрасывает — иначе вход владельца посреди атаки открывал бы перебор заново.
 *
 * Считаются и неизвестные логины: если бы предел срабатывал только для
 * существующих записей, ответ 429 выдавал бы, что логин существует (ТЗ 8.2, п. 3).
 *
 * Цена (принята Заказчиком 04.12.2026): атакующий может закрыть вход на этот
 * логин до часа. Счётчики в памяти и обнуляются при перезапуске сервиса (Б6,
 * принято как есть).
 */
export const LOGIN_ACCOUNT_RATE = { max: 30, windowMs: 60 * 60 * 1000 } as const;

/** Сколько логинов держать в памяти: защита от переполнения случайными логинами. */
export const LOGIN_GUARD_MAX_KEYS = 10_000;

interface Entry {
  start: number;
  failures: number;
}

export class LoginGuard {
  private readonly entries = new Map<string, Entry>();

  constructor(
    private readonly max: number = LOGIN_ACCOUNT_RATE.max,
    private readonly windowMs: number = LOGIN_ACCOUNT_RATE.windowMs,
    private readonly maxKeys: number = LOGIN_GUARD_MAX_KEYS,
  ) {}

  /** Сколько миллисекунд вход на логин ещё закрыт; 0 — открыт. */
  lockedFor(login: string, now: number): number {
    const e = this.live(login, now);
    return e && e.failures >= this.max ? e.start + this.windowMs - now : 0;
  }

  /** Учесть неудачу; `true` — этой неудачей предел только что достигнут. */
  fail(login: string, now: number): boolean {
    let e = this.live(login, now);
    if (!e) {
      this.makeRoom(now);
      e = { start: now, failures: 0 };
      this.entries.set(login, e);
    }
    e.failures += 1;
    return e.failures === this.max;
  }

  get size(): number {
    return this.entries.size;
  }

  private live(login: string, now: number): Entry | undefined {
    const e = this.entries.get(login);
    if (e && now - e.start >= this.windowMs) {
      this.entries.delete(login);
      return undefined;
    }
    return e;
  }

  /** Сначала выбрасываются истёкшие окна, затем — самые старые записи. */
  private makeRoom(now: number): void {
    if (this.entries.size < this.maxKeys) return;
    for (const [k, e] of this.entries) {
      if (now - e.start >= this.windowMs) this.entries.delete(k);
    }
    for (const k of this.entries.keys()) {
      if (this.entries.size < this.maxKeys) break;
      this.entries.delete(k);
    }
  }
}

/** «Спробуйте за N хв» — тот же текст, что у общего предела (ТЗ 8.1, п. 6). */
export function retryMessage(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return minutes <= 1
    ? 'Занадто багато спроб. Спробуйте за хвилину'
    : `Занадто багато спроб. Спробуйте за ${minutes} хв`;
}
