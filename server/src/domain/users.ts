/**
 * Учётные записи (ТЗ 6.4, 9.1, 9.2; решение 069): создание, роль, блокировка,
 * сброс пароля. Делает только владелец. Временный пароль составляет сервис и
 * показывает один раз; в БД он лежит только хэшем, в журнал не попадает.
 */
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { LOGIN_RE, normalizeLogin } from './auth-schemas.js';
import { ApiError } from './errors.js';
import { DuplicateKeyError, type Role, type Store, type User, type UserPatch } from './model.js';
import { hashPassword } from './password.js';

/** Без похожих знаков (0/o, 1/l/i): пароль переписывают с экрана на бумагу. */
const TEMP_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const TEMP_GROUPS = 4;
const TEMP_GROUP_LEN = 4;

/** Четыре группы по четыре знака через дефис: 19 знаков, около 79 бит. */
export function generateTemporaryPassword(): string {
  const groups: string[] = [];
  for (let g = 0; g < TEMP_GROUPS; g += 1) {
    let s = '';
    for (let i = 0; i < TEMP_GROUP_LEN; i += 1) s += TEMP_ALPHABET[randomInt(TEMP_ALPHABET.length)];
    groups.push(s);
  }
  return groups.join('-');
}

export interface UserListItem {
  id: string;
  login: string;
  displayName: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export function userListItem(u: User): UserListItem {
  return {
    id: u.id,
    login: u.login,
    displayName: u.displayName,
    role: u.role,
    active: u.active,
    mustChangePassword: u.mustChangePassword,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
  };
}

const ROLE = z.enum(['owner', 'editor']);
const DISPLAY_NAME = z.string().trim().min(1).max(80);

export const createUserBodySchema = z.object({
  login: z.string().max(64),
  displayName: z.string().max(200),
  role: ROLE,
});

export const updateUserBodySchema = z
  .object({
    displayName: z.string().max(200).optional(),
    role: ROLE.optional(),
    active: z.boolean().optional(),
  })
  .strict();

function badField(field: string, message: string): ApiError {
  return new ApiError('VALIDATION_FAILED', message, { fields: { [field]: message } });
}

function checkDisplayName(raw: string): string {
  const r = DISPLAY_NAME.safeParse(raw);
  if (!r.success) return '';
  return r.data;
}

/** Список: владельцы первыми, затем по имени; заблокированные — в конце. */
export async function listUsers(store: Store): Promise<UserListItem[]> {
  const users = await store.listUsers();
  return users
    .slice()
    .sort(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        (a.role === b.role ? 0 : a.role === 'owner' ? -1 : 1) ||
        a.displayName.localeCompare(b.displayName, 'uk'),
    )
    .map(userListItem);
}

export async function createUser(
  store: Store,
  actor: User,
  body: z.infer<typeof createUserBodySchema>,
  now: Date,
): Promise<{ user: UserListItem; temporaryPassword: string }> {
  const login = normalizeLogin(body.login);
  if (!LOGIN_RE.test(login)) {
    throw badField(
      'login',
      'Логін: від 3 до 32 знаків — латинські літери, цифри, крапка, дефіс або підкреслення',
    );
  }
  const displayName = checkDisplayName(body.displayName);
  if (!displayName) throw badField('displayName', 'Вкажіть ім’я — до 80 знаків');

  const temporaryPassword = generateTemporaryPassword();
  let created: User;
  try {
    created = await store.createUser({
      login,
      displayName,
      passwordHash: await hashPassword(temporaryPassword),
      role: body.role,
      active: true,
      mustChangePassword: true,
      createdAt: now,
      lastLoginAt: null,
      passwordChangedAt: null,
    });
  } catch (err) {
    if (err instanceof DuplicateKeyError) throw badField('login', 'Такий логін уже є');
    throw err;
  }
  await store.appendLog({
    at: now,
    userId: actor.id,
    action: 'user.create',
    entity: 'user',
    entityId: created.id,
    result: 'ok',
    details: { title: created.login, role: created.role },
  });
  return { user: userListItem(created), temporaryPassword };
}

async function findUser(store: Store, id: string): Promise<User> {
  const target = await store.findUserById(id);
  if (!target) throw new ApiError('NOT_FOUND', 'Користувача не знайдено');
  return target;
}

export async function updateUser(
  store: Store,
  actor: User,
  id: string,
  body: z.infer<typeof updateUserBodySchema>,
  now: Date,
): Promise<UserListItem> {
  const target = await findUser(store, id);
  const self = target.id === actor.id;
  if (self && (body.role !== undefined || body.active !== undefined)) {
    // Себя не понизить и не заблокировать: иначе владелец запирает сам себя.
    // Отсюда же следует, что действующий владелец всегда остаётся: правит
    // только владелец, а себя он не трогает.
    throw new ApiError('FORBIDDEN', 'Власну роль і доступ змінити не можна');
  }

  const patch: UserPatch = {};
  if (body.displayName !== undefined) {
    const displayName = checkDisplayName(body.displayName);
    if (!displayName) throw badField('displayName', 'Вкажіть ім’я — до 80 знаків');
    if (displayName !== target.displayName) patch.displayName = displayName;
  }
  if (body.role !== undefined && body.role !== target.role) patch.role = body.role;
  if (body.active !== undefined && body.active !== target.active) patch.active = body.active;

  if (Object.keys(patch).length === 0) return userListItem(target);
  await store.updateUser(target.id, patch);
  // ТЗ 9.2, п. 7: блокировка гасит сессии немедленно.
  if (patch.active === false) await store.deleteUserSessions(target.id);

  const changed: Record<string, string | boolean> = {};
  if (patch.displayName !== undefined) changed['displayName'] = true;
  if (patch.role !== undefined) changed['role'] = patch.role;
  if (patch.active !== undefined) changed['active'] = patch.active;
  await store.appendLog({
    at: now,
    userId: actor.id,
    action:
      patch.active === undefined ? 'user.update' : patch.active ? 'user.unblock' : 'user.block',
    entity: 'user',
    entityId: target.id,
    result: 'ok',
    details: { title: target.login, ...changed },
  });
  return userListItem({ ...target, ...patch });
}

export async function resetPassword(
  store: Store,
  actor: User,
  id: string,
  now: Date,
): Promise<{ user: UserListItem; temporaryPassword: string }> {
  const target = await findUser(store, id);
  if (target.id === actor.id) {
    throw new ApiError('FORBIDDEN', 'Свій пароль змініть у розділі «Змінити пароль»');
  }
  const temporaryPassword = generateTemporaryPassword();
  const patch: UserPatch = {
    passwordHash: await hashPassword(temporaryPassword),
    mustChangePassword: true,
    passwordChangedAt: now,
  };
  await store.updateUser(target.id, patch);
  // Старый пароль мог уйти чужому: все сессии этого пользователя закрываются.
  await store.deleteUserSessions(target.id);
  await store.appendLog({
    at: now,
    userId: actor.id,
    action: 'user.password-reset',
    entity: 'user',
    entityId: target.id,
    result: 'ok',
    details: { title: target.login },
  });
  return { user: userListItem({ ...target, ...patch }), temporaryPassword };
}
