import { describe, expect, it } from 'vitest';
import { parseRoute, pathOf } from './routes';
import { checkNewUser, stateLabel } from './users';

describe('users page helpers', () => {
  it('route /admin/users', () => {
    expect(parseRoute('/admin/users')).toEqual({ page: 'users' });
    expect(pathOf({ page: 'users' })).toBe('/admin/users');
  });

  it('state label: blocked first, then pending temporary password', () => {
    expect(stateLabel({ active: false, mustChangePassword: true })).toBe('Заблоковано');
    expect(stateLabel({ active: true, mustChangePassword: true })).toBe(
      'Чекає на зміну тимчасового пароля',
    );
    expect(stateLabel({ active: true, mustChangePassword: false })).toBe('Активний');
  });

  it('checks the form before sending', () => {
    expect(checkNewUser({ displayName: ' ', login: '', role: 'editor' })).toEqual({
      displayName: 'Вкажіть ім’я та прізвище',
      login: 'Вкажіть логін',
    });
    expect(checkNewUser({ displayName: 'Олена', login: 'олена', role: 'editor' }).login).toMatch(
      /латинські/,
    );
    expect(checkNewUser({ displayName: 'Олена', login: ' Olena.K ', role: 'editor' })).toEqual({});
  });
});
