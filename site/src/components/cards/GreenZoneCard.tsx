/**
 * Карточка объекта в перечне «Зелені зони» (ТЗ 4.11; решение 060): вся
 * карточка — ссылка на страницу объекта. Обложка — первое фото галереи; фото
 * нет — иллюстрация из палитры (та же, что у ленты «Новини»), без снимков
 * со стороны.
 */
export interface GreenZoneCardPhoto {
  src: string;
  srcSet?: string | undefined;
  alt: string;
}

export interface GreenZoneCardProps {
  title: string;
  href: string;
  address: string;
  /** «Парк» или «Сквер» */
  kindLabel: string;
  area?: string | undefined;
  photo?: GreenZoneCardPhoto | undefined;
}

export function ZonePlaceholder() {
  return (
    <div className="card__media card__media--zone" aria-hidden="true">
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" focusable="false">
        <rect width="160" height="120" className="ill-sky" />
        <path d="M0 82 Q40 66 80 78 T160 72 V120 H0 Z" className="ill-hill" />
        <path d="M0 96 Q50 84 100 94 T160 92 V120 H0 Z" className="ill-ground" />
        <rect x="35" y="62" width="3" height="22" className="ill-trunk" />
        <circle cx="36.5" cy="57" r="12" className="ill-crown" />
        <rect x="112" y="54" width="3" height="28" className="ill-trunk" />
        <circle cx="113.5" cy="48" r="14" className="ill-crown" />
        <circle cx="129" cy="62" r="9" className="ill-crown ill-crown--light" />
      </svg>
    </div>
  );
}

export function GreenZoneCard({
  title,
  href,
  address,
  kindLabel,
  area,
  photo,
}: GreenZoneCardProps) {
  return (
    <li>
      <a className="card card--link card--zone" href={href}>
        {photo ? (
          <div className="card__media card__media--zone">
            <img
              className="card__photo"
              src={photo.src}
              srcSet={photo.srcSet}
              sizes="(min-width: 1024px) 380px, (min-width: 600px) 50vw, 100vw"
              alt={photo.alt}
              width={400}
              height={300}
              loading="lazy"
              decoding="async"
            />
          </div>
        ) : (
          <ZonePlaceholder />
        )}
        <h2 className="card__title">{title}</h2>
        <p className="card__text">{address}</p>
        <p className="card__meta">{area ? `${kindLabel} · ${area}` : kindLabel}</p>
      </a>
    </li>
  );
}
