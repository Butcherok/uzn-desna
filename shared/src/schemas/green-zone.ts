import { z } from 'zod';
import { envelopeSchema } from './envelope.js';
import { langText, richLangText } from './lang-text.js';

/**
 * Объект «Зелені зони району» — сущность `GreenZone` (ТЗ 4.11, 6.2, 13.1;
 * решение 060).
 *
 * Обложка карточки — первый снимок галереи: отдельного поля фото нет, редактор
 * не держит одно и то же фото дважды. Подписей у снимков нет (решение
 * Заказчика 30.11.2026); `photoAlt` необязателен — без него сайт выводит
 * «<Назва> — фото N з M».
 *
 * `kind` делит перечень на «Парки» и «Сквери»; паркова зона — `square`.
 * `areaHa` — гектары как в источнике (до шести знаков, решение 018).
 * `description` хранит до 4000 знаков; на странице без раскрытия видно
 * целыми абзацами до 1200 (`GREEN_ZONE_DESCRIPTION_PREVIEW`).
 */
export const GREEN_ZONE_KINDS = ['park', 'square'] as const;
export type GreenZoneKind = (typeof GREEN_ZONE_KINDS)[number];

export const GREEN_ZONE_GALLERY_MAX = 12;
export const GREEN_ZONE_DESCRIPTION_MAX = 4000;
export const GREEN_ZONE_DESCRIPTION_PREVIEW = 1200;

export const greenZonePhotoSchema = z.object({
  /** Путь в репозитории: `media/green-zones/…` (ТЗ 6.1, п. 9; 8.4, п. 5) */
  photoPath: z
    .string()
    .max(200)
    .regex(
      /^media\/green-zones\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:jpg|png|webp)$/u,
      'Путь вида media/green-zones/имя.webp',
    ),
  photoAlt: langText(150).optional(),
});

export type GreenZonePhoto = z.infer<typeof greenZonePhotoSchema>;

export const greenZoneSchema = z
  .object({
    slug: z
      .string()
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u, 'Слаг: латиница, цифры и дефис'),
    kind: z.enum(GREEN_ZONE_KINDS),
    title: langText(150),
    /** Адрес или ориентир */
    address: langText(200),
    areaHa: z.number().positive().max(100_000).optional(),
    description: richLangText(GREEN_ZONE_DESCRIPTION_MAX).optional(),
    /** Точка или поиск в Google Maps */
    mapUrl: z.url().max(500).optional(),
    gallery: z.array(greenZonePhotoSchema).max(GREEN_ZONE_GALLERY_MAX).optional(),
    order: z.number().int().nonnegative(),
  })
  .refine(
    (zone) =>
      new Set((zone.gallery ?? []).map((p) => p.photoPath)).size === (zone.gallery ?? []).length,
    { message: 'Одне фото двічі в галереї', path: ['gallery'] },
  );

export type GreenZone = z.infer<typeof greenZoneSchema>;

export const greenZonesFileSchema = envelopeSchema.extend({
  items: z.array(greenZoneSchema),
});

/**
 * Утверждённый перечень для однократного внесения в БД (решение 060, по
 * образцу 059): сервер вносит записи при запуске, если объектов ещё нет.
 */
export const greenZonesSeedSchema = z.object({
  schemaVersion: z.literal(1),
  approvedAt: z.iso.date(),
  approvedBy: z.string().min(1).max(200),
  sourceUrl: z.url(),
  items: z.array(greenZoneSchema),
});

export type GreenZonesSeed = z.infer<typeof greenZonesSeedSchema>;
