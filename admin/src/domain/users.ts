/**
 * «Користувачі» (ТЗ 9.1, 9.2; решение 069): только владелец. Чистые функции
 * для страницы — подписи, проверка формы до отправки.
 */
export type Role = 'owner' | 'editor';

export interface UserItem {
  id: string;
  login: string;
  displayName: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface IssuedPassword {
  user: UserItem;
  temporaryPassword: string;
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Власник',
  editor: 'Редактор',
};

export const ROLE_HINT: Record<Role, string> = {
  editor: 'Править розділи сайту, приховує картки стрічки, публікує зміни.',
  owner:
    'Усе, що редактор, а також користувачі, журнал дій, резервні копії, словник стрічки й видалення файлів.',
};

/** Состояние учётной записи одной фразой. */
export function stateLabel(u: Pick<UserItem, 'active' | 'mustChangePassword'>): string {
  if (!u.active) return 'Заблоковано';
  if (u.mustChangePassword) return 'Чекає на зміну тимчасового пароля';
  return 'Активний';
}

/** Тот же формат логина, что у сервиса (ТЗ 6.4). */
export const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;

export interface NewUserForm {
  displayName: string;
  login: string;
  role: Role;
}

export type NewUserErrors = Partial<Record<'displayName' | 'login', string>>;

export function checkNewUser(f: NewUserForm): NewUserErrors {
  const errors: NewUserErrors = {};
  const name = f.displayName.trim();
  if (!name) errors.displayName = 'Вкажіть ім’я та прізвище';
  else if (name.length > 80) errors.displayName = 'Ім’я — до 80 знаків';
  const login = f.login.trim().toLowerCase();
  if (!login) errors.login = 'Вкажіть логін';
  else if (!LOGIN_RE.test(login))
    errors.login =
      'Логін: від 3 до 32 знаків — латинські літери, цифри, крапка, дефіс або підкреслення';
  return errors;
}
