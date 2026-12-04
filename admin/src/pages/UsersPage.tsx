/**
 * «Користувачі» (ТЗ 9.1, 9.2; решение 069): только владелец. Завести
 * редактора, выдать временный пароль, сбросить его, заблокировать. Пароль
 * составляет сервис и показывает один раз; себя владелец здесь не меняет.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ErrorBox } from '../components/Status';
import { formatDateTime } from '../domain/kinds';
import {
  checkNewUser,
  ROLE_HINT,
  ROLE_LABEL,
  stateLabel,
  type IssuedPassword,
  type NewUserErrors,
  type Role,
  type UserItem,
} from '../domain/users';
import { api } from '../gateway/admin-api';
import { ApiRequestError } from '../gateway/api';
import { useAdmin } from './context';
import { useFailure } from './ListPage';

export function UsersPage({ currentLogin }: { currentLogin: string }) {
  const { onSlow, notify } = useAdmin();
  const failure = useFailure();
  const [items, setItems] = useState<UserItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [issued, setIssued] = useState<{ kind: 'new' | 'reset'; data: IssuedPassword } | null>(
    null,
  );

  useEffect(() => {
    api
      .users({ onSlow })
      .then((r) => {
        setItems(r.items);
        setLoadError(null);
      })
      .catch((err: unknown) => setLoadError(failure(err)));
  }, [onSlow, failure, attempt]);

  const replace = useCallback(
    (u: UserItem) => setItems((list) => list?.map((x) => (x.id === u.id ? u : x)) ?? list),
    [],
  );

  const act = async (u: UserItem, run: () => Promise<void>) => {
    setBusyId(u.id);
    setActionError(null);
    try {
      await run();
    } catch (err) {
      setActionError(failure(err));
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = (u: UserItem) => {
    if (
      u.active &&
      !window.confirm(
        `Заблокувати «${u.displayName}»? Вхід припиниться одразу. Записи в журналі дій збережуться.`,
      )
    )
      return;
    void act(u, async () => {
      const next = await api.updateUser(u.id, { active: !u.active }, { onSlow });
      replace(next);
      notify({
        text: next.active ? `«${u.displayName}» розблоковано.` : `«${u.displayName}» заблоковано.`,
      });
    });
  };

  const changeRole = (u: UserItem) => {
    const role: Role = u.role === 'owner' ? 'editor' : 'owner';
    if (!window.confirm(`Зробити «${u.displayName}» — ${ROLE_LABEL[role].toLowerCase()}ом?`))
      return;
    void act(u, async () => {
      replace(await api.updateUser(u.id, { role }, { onSlow }));
      notify({ text: `Роль «${u.displayName}»: ${ROLE_LABEL[role].toLowerCase()}.` });
    });
  };

  const reset = (u: UserItem) => {
    if (
      !window.confirm(
        `Видати «${u.displayName}» новий тимчасовий пароль? Старий перестане діяти, усі входи цього користувача буде закрито.`,
      )
    )
      return;
    void act(u, async () => {
      const data = await api.resetPassword(u.id, { onSlow });
      replace(data.user);
      setIssued({ kind: 'reset', data });
    });
  };

  return (
    <>
      <h1>Користувачі</h1>
      <p className="lead">
        Кожна людина, яка працює в адмініструванні, входить під своїм логіном — так у журналі дій
        видно, хто що змінив. Користувачів не видаляють: того, хто більше не працює, блокують.
      </p>

      {issued && <IssuedBox issued={issued} onClose={() => setIssued(null)} />}

      {loadError && <ErrorBox text={loadError} onRetry={() => setAttempt((a) => a + 1)} />}
      {actionError && <ErrorBox text={actionError} />}
      {items === null && !loadError && <p>Завантажуємо…</p>}

      {items && (
        <ul className="rows">
          {items.map((u) => {
            const self = u.login === currentLogin;
            const busy = busyId === u.id;
            return (
              <li key={u.id} className="row row--stacked">
                <div className="row__main">
                  <p className="row__title">
                    {u.displayName}
                    {self && ' (ви)'}
                  </p>
                  <p className="row__meta">
                    {u.login} · {ROLE_LABEL[u.role]} · {stateLabel(u)} · останній вхід:{' '}
                    {formatDateTime(u.lastLoginAt)}
                  </p>
                </div>
                {!self && (
                  <div className="row__actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--inline"
                      disabled={busy || !u.active}
                      onClick={() => reset(u)}
                    >
                      Новий тимчасовий пароль
                      <span className="visually-hidden">: {u.displayName}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--inline"
                      disabled={busy || !u.active}
                      onClick={() => changeRole(u)}
                    >
                      {u.role === 'owner' ? 'Зробити редактором' : 'Зробити власником'}
                      <span className="visually-hidden">: {u.displayName}</span>
                    </button>
                    <button
                      type="button"
                      className={`btn btn--inline ${u.active ? 'btn--quiet btn--danger' : 'btn--ghost'}`}
                      disabled={busy}
                      onClick={() => toggleActive(u)}
                    >
                      {u.active ? 'Заблокувати' : 'Розблокувати'}
                      <span className="visually-hidden">: {u.displayName}</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {items && (
        <NewUserForm
          onCreated={(data) => {
            setItems((list) => (list ? [...list, data.user] : list));
            setIssued({ kind: 'new', data });
          }}
        />
      )}
    </>
  );
}

function IssuedBox({
  issued,
  onClose,
}: {
  issued: { kind: 'new' | 'reset'; data: IssuedPassword };
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const { user, temporaryPassword } = issued.data;
  useEffect(() => ref.current?.focus(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="alert" role="status" tabIndex={-1} ref={ref}>
      <p>
        {issued.kind === 'new'
          ? `Користувача «${user.displayName}» створено.`
          : `Для «${user.displayName}» видано новий тимчасовий пароль.`}
      </p>
      <p>
        Логін: <code>{user.login}</code>
        <br />
        Тимчасовий пароль: <code className="secret">{temporaryPassword}</code>
      </p>
      <p>
        Передайте пароль особисто, не пересилайте в месенджері. Після закриття цього повідомлення
        його більше не буде видно. Під час першого входу користувач задасть власний пароль.
      </p>
      <button type="button" className="btn btn--ghost btn--inline" onClick={() => void copy()}>
        {copied ? 'Скопійовано' : 'Скопіювати пароль'}
      </button>{' '}
      <button type="button" className="btn btn--inline" onClick={onClose}>
        Я записав пароль — закрити
      </button>
    </div>
  );
}

function NewUserForm({ onCreated }: { onCreated: (d: IssuedPassword) => void }) {
  const { onSlow } = useAdmin();
  const failure = useFailure();
  const [displayName, setDisplayName] = useState('');
  const [login, setLogin] = useState('');
  const [role, setRole] = useState<Role>('editor');
  const [errors, setErrors] = useState<NewUserErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const loginRef = useRef<HTMLInputElement>(null);

  const showErrors = (e: NewUserErrors) => {
    setErrors(e);
    if (e.displayName) nameRef.current?.focus();
    else if (e.login) loginRef.current?.focus();
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    const form = { displayName, login, role };
    const found = checkNewUser(form);
    if (Object.keys(found).length > 0) return showErrors(found);
    setBusy(true);
    setError(null);
    setErrors({});
    try {
      const data = await api.createUser(
        { displayName: displayName.trim(), login: login.trim().toLowerCase(), role },
        { onSlow },
      );
      setDisplayName('');
      setLogin('');
      setRole('editor');
      onCreated(data);
    } catch (err) {
      const fields = err instanceof ApiRequestError ? err.failure.fields : {};
      if (fields['login'] || fields['displayName']) {
        showErrors({
          ...(fields['displayName'] ? { displayName: fields['displayName'] } : {}),
          ...(fields['login'] ? { login: fields['login'] } : {}),
        });
      } else setError(failure(err));
    } finally {
      setBusy(false);
    }
  };

  const text = (
    id: 'displayName' | 'login',
    label: string,
    value: string,
    set: (v: string) => void,
    ref: React.RefObject<HTMLInputElement | null>,
    hint: string,
  ) => (
    <div className="field">
      <label className="field__label" htmlFor={`u-${id}`}>
        {label}
      </label>
      <input
        id={`u-${id}`}
        ref={ref}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => set(e.target.value)}
        aria-invalid={errors[id] ? true : undefined}
        aria-describedby={`u-${id}-hint${errors[id] ? ` u-${id}-err` : ''}`}
      />
      <p className="field__hint" id={`u-${id}-hint`}>
        {hint}
      </p>
      {errors[id] && (
        <p className="field__error" id={`u-${id}-err`}>
          {errors[id]}
        </p>
      )}
    </div>
  );

  return (
    <>
      <h2 className="users__add">Додати користувача</h2>
      <form className="form form--narrow" onSubmit={(e) => void submit(e)} noValidate>
        {error && <ErrorBox text={error} />}
        {text(
          'displayName',
          'Ім’я та прізвище',
          displayName,
          setDisplayName,
          nameRef,
          'Так людину видно в журналі дій.',
        )}
        {text(
          'login',
          'Логін',
          login,
          setLogin,
          loginRef,
          'Латиницею, без пробілів, наприклад olena.k. Не адреса пошти.',
        )}
        <fieldset className="group">
          <legend>Роль</legend>
          {(['editor', 'owner'] as const).map((r) => (
            <div key={r} className="field field--check">
              <input
                id={`u-role-${r}`}
                type="radio"
                name="role"
                checked={role === r}
                onChange={() => setRole(r)}
                aria-describedby={`u-role-${r}-hint`}
              />
              <label htmlFor={`u-role-${r}`}>{ROLE_LABEL[r]}</label>
              <p className="field__hint" id={`u-role-${r}-hint`}>
                {ROLE_HINT[r]}
              </p>
            </div>
          ))}
        </fieldset>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Створюємо…' : 'Створити й видати тимчасовий пароль'}
        </button>
      </form>
    </>
  );
}
