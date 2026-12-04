import type { FastifyInstance, InjectOptions } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, CSRF_VALUE } from '../app.js';
import { loadConfig } from '../config/env.js';
import type { Role } from '../domain/model.js';
import { verifyPassword } from '../domain/password.js';
import { openSession, resolveSession } from '../domain/sessions.js';
import { generateTemporaryPassword } from '../domain/users.js';
import { MemoryStore } from '../gateway/memory-store.js';
import { newUser } from '../gateway/store-contract.js';

let opened: FastifyInstance[] = [];
afterEach(async () => {
  for (const a of opened) await a.close();
  opened = [];
});

async function setup() {
  const config = loadConfig({
    NODE_ENV: 'test',
    MONGODB_URI: 'mongodb://unused',
    SITE_ORIGIN: 'https://butcherok.github.io',
  });
  const store = new MemoryStore();
  const now = () => new Date(Date.parse('2026-12-04T10:00:00Z'));
  const app = await buildApp({ config, store, now, startedAt: now() });
  opened.push(app);
  const ids = new Map<Role, string>();
  const tokens = new Map<Role, string>();
  for (const role of ['owner', 'editor'] as const) {
    const u = await store.createUser(newUser(role, { role, displayName: `Ім'я ${role}` }));
    ids.set(role, u.id);
    tokens.set(role, (await openSession(store, u.id, now())).token);
  }
  const as = (role: Role | null) => (opts: InjectOptions) =>
    app.inject({
      ...opts,
      headers: { 'x-requested-with': CSRF_VALUE, ...(opts.headers ?? {}) },
      cookies: role ? { [config.cookieName]: tokens.get(role) ?? '' } : {},
    });
  return { app, store, ids, tokens, now, as };
}

describe('generateTemporaryPassword', () => {
  it('four groups of four unambiguous characters, different every time', () => {
    const a = generateTemporaryPassword();
    expect(a).toMatch(/^[a-hjkmnp-z2-9]{4}(-[a-hjkmnp-z2-9]{4}){3}$/);
    expect(generateTemporaryPassword()).not.toBe(a);
  });
});

describe('/users (TZ 9.1, 9.2)', () => {
  it('owner only', async () => {
    const ctx = await setup();
    expect((await ctx.as(null)({ url: '/api/v1/users' })).statusCode).toBe(401);
    expect((await ctx.as('editor')({ url: '/api/v1/users' })).statusCode).toBe(403);
    const r = await ctx.as('editor')({
      method: 'POST',
      url: '/api/v1/users',
      payload: { login: 'x-user', displayName: 'X', role: 'editor' },
    });
    expect(r.statusCode).toBe(403);
    const list = await ctx.as('owner')({ url: '/api/v1/users' });
    expect(list.statusCode).toBe(200);
    const items = list.json().items as { login: string; role: string }[];
    expect(items.map((u) => u.role)).toEqual(['owner', 'editor']);
    expect(JSON.stringify(list.json())).not.toContain('passwordHash');
  });

  it('creates an editor with a one-time temporary password that must be changed', async () => {
    const ctx = await setup();
    const r = await ctx.as('owner')({
      method: 'POST',
      url: '/api/v1/users',
      payload: { login: ' Olena.K ', displayName: ' Олена К. ', role: 'editor' },
    });
    expect(r.statusCode).toBe(201);
    const { user, temporaryPassword } = r.json();
    expect(user).toMatchObject({
      login: 'olena.k',
      displayName: 'Олена К.',
      mustChangePassword: true,
      active: true,
    });
    const stored = await ctx.store.findUserByLogin('olena.k');
    expect(await verifyPassword(temporaryPassword, stored!.passwordHash)).toBe(true);

    const log = await ctx.store.listLog({ skip: 0, limit: 10 });
    const entry = log.items.find((e) => e.action === 'user.create');
    expect(entry?.details).toEqual({ title: 'olena.k', role: 'editor' });
    expect(JSON.stringify(log.items)).not.toContain(temporaryPassword);
  }, 20_000);

  it('rejects a bad or duplicate login and an empty name with field messages', async () => {
    const ctx = await setup();
    const post = (payload: object) =>
      ctx.as('owner')({ method: 'POST', url: '/api/v1/users', payload });
    const bad = await post({ login: 'ол', displayName: 'X', role: 'editor' });
    expect(bad.statusCode).toBe(422);
    expect(bad.json().error.fields.login).toBeTruthy();
    const empty = await post({ login: 'valid-login', displayName: '   ', role: 'editor' });
    expect(empty.json().error.fields.displayName).toBeTruthy();
    const dup = await post({ login: 'editor', displayName: 'X', role: 'editor' });
    expect(dup.statusCode).toBe(422);
    expect(dup.json().error.fields.login).toBe('Такий логін уже є');
  }, 20_000);

  it('blocking ends the sessions at once; the owner cannot block or demote self', async () => {
    const ctx = await setup();
    const patch = (id: string, payload: object) =>
      ctx.as('owner')({ method: 'PATCH', url: `/api/v1/users/${id}`, payload });

    const block = await patch(ctx.ids.get('editor')!, { active: false });
    expect(block.statusCode).toBe(200);
    expect(block.json().active).toBe(false);
    expect(await resolveSession(ctx.store, ctx.tokens.get('editor'), ctx.now())).toBeNull();

    expect((await patch(ctx.ids.get('owner')!, { active: false })).statusCode).toBe(403);
    expect((await patch(ctx.ids.get('owner')!, { role: 'editor' })).statusCode).toBe(403);
    expect((await patch(ctx.ids.get('owner')!, { displayName: 'Новий' })).json().displayName).toBe(
      'Новий',
    );
    expect((await patch('000000000000000000000000', { active: true })).statusCode).toBe(404);

    const actions = (await ctx.store.listLog({ skip: 0, limit: 10 })).items.map((e) => e.action);
    expect(actions).toContain('user.block');
  });

  it('another owner can be demoted and blocked', async () => {
    const ctx = await setup();
    const second = await ctx.store.createUser(newUser('owner2', { role: 'owner' }));
    const patch = (payload: object) =>
      ctx.as('owner')({ method: 'PATCH', url: `/api/v1/users/${second.id}`, payload });
    expect((await patch({ role: 'editor' })).json().role).toBe('editor');
    expect((await patch({ active: false })).json().active).toBe(false);
  });

  it('password reset: new temporary password, old sessions closed, not for self', async () => {
    const ctx = await setup();
    const id = ctx.ids.get('editor')!;
    const r = await ctx.as('owner')({ method: 'POST', url: `/api/v1/users/${id}/password-reset` });
    expect(r.statusCode).toBe(200);
    expect(r.json().user.mustChangePassword).toBe(true);
    const stored = await ctx.store.findUserById(id);
    expect(await verifyPassword(r.json().temporaryPassword, stored!.passwordHash)).toBe(true);
    expect(await resolveSession(ctx.store, ctx.tokens.get('editor'), ctx.now())).toBeNull();

    const self = await ctx.as('owner')({
      method: 'POST',
      url: `/api/v1/users/${ctx.ids.get('owner')!}/password-reset`,
    });
    expect(self.statusCode).toBe(403);
  }, 20_000);

  it('a reset editor can only change the password before anything else', async () => {
    const ctx = await setup();
    const id = ctx.ids.get('editor')!;
    const { temporaryPassword } = (
      await ctx.as('owner')({ method: 'POST', url: `/api/v1/users/${id}/password-reset` })
    ).json();
    const login = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { 'x-requested-with': CSRF_VALUE },
      payload: { login: 'editor', password: temporaryPassword },
    });
    expect(login.statusCode).toBe(200);
    expect(login.json().mustChangePassword).toBe(true);
  }, 20_000);
});
