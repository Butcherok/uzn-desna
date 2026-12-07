/**
 * Каркас страницы входа (ТЗ 9.2, п. 1; решение 076, Д 29–30): карточка по
 * центру экрана, знак предприятия, заголовок в одну строку, над карточкой —
 * ссылка «← На сайт». Тот же каркас у экрана проверки входа, чтобы вид не
 * прыгал, пока сервис отвечает.
 */
import type { ReactNode } from 'react';
import { ADMIN_CONFIG } from '../config/admin';

/** Знак «дерево в колі» — тот же рисунок, что `public/favicon.svg`. */
function BrandMark() {
  return (
    <svg
      className="login__mark"
      viewBox="0 0 32 32"
      width="56"
      height="56"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="login-mark-disc">
          <circle cx="16" cy="16" r="16" />
        </clipPath>
      </defs>
      <circle cx="16" cy="16" r="16" fill="#2F583F" />
      <circle cx="10.24" cy="16.21" r="6.29" fill="#A8D89D" />
      <circle cx="21.76" cy="16.21" r="6.29" fill="#A8D89D" />
      <circle cx="16" cy="11.84" r="7.36" fill="#A8D89D" />
      <rect x="10.24" y="13.87" width="11.52" height="8.64" fill="#A8D89D" />
      <rect x="14.51" y="21.87" width="2.99" height="3.63" fill="#A8D89D" />
      <rect x="15.04" y="13.49" width="1.92" height="9.17" fill="#2F583F" />
      <rect
        x="0"
        y="25.92"
        width="32"
        height="1.28"
        fill="#A8D89D"
        clipPath="url(#login-mark-disc)"
      />
    </svg>
  );
}

export function LoginShell({ children }: { children: ReactNode }) {
  return (
    <main className="login" id="main">
      <p className="login__back">
        <a href={ADMIN_CONFIG.siteUrl}>← На сайт</a>
      </p>
      <section className="login__card" aria-labelledby="login-title">
        <header className="login__head">
          <BrandMark />
          <h1 id="login-title" className="login__title">
            Вхід для редакторів
          </h1>
          <p className="login__sub">Сайт КП УЗН Деснянського району</p>
        </header>
        {children}
      </section>
    </main>
  );
}
