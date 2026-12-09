import { z } from 'zod';

/**
 * Утверждённый Заказчиком файл переводов (ТЗ 4.13; решение 059):
 * `data/seed/en-content.json` (решение 059) и `data/seed/en-pages.json` (решение 063). Сервер при запуске вписывает `en` из него
 * только в пустые английские поля и только там, где украинский текст в БД
 * совпадает с утверждённым `uk`: перевод изменившегося текста не подставляется.
 */
const CYRILLIC = /[Ѐ-ӿ]/u;

export const translationSeedItemSchema = z.object({
  kind: z.enum([
    'contacts',
    'enterprise',
    'services',
    'leaders',
    'vacancies',
    'public-docs',
    'static-blocks',
    'green-zones',
  ]),
  /** Ключ записи: `slug` или `singleton` */
  key: z.string().min(1),
  /** Путь к языковому полю внутри данных записи: `['bio']`, `['areas', 2, 'name']` */
  path: z.array(z.union([z.string().min(1), z.number().int().nonnegative()])).min(1),
  uk: z.string().min(1),
  en: z
    .string()
    .trim()
    .min(1)
    .refine((s) => !CYRILLIC.test(s), 'кирилиця в англійському тексті'),
});

export const translationSeedSchema = z.object({
  schemaVersion: z.literal(1),
  /** Дата утверждения Заказчиком, `YYYY-MM-DD` */
  approvedAt: z.iso.date(),
  approvedBy: z.string().min(1),
  items: z.array(translationSeedItemSchema).min(1),
});

export type TranslationSeedItem = z.infer<typeof translationSeedItemSchema>;
export type TranslationSeed = z.infer<typeof translationSeedSchema>;

/**
 * Утверждённые правки украинских текстов (решение 064): сервер меняет текст,
 * только если в БД он совпадает с `old` — правка из админки не затирается.
 */
export const textFixSeedSchema = z.object({
  schemaVersion: z.literal(1),
  approvedAt: z.iso.date(),
  approvedBy: z.string().min(1),
  items: z
    .array(
      z.object({
        kind: translationSeedItemSchema.shape.kind,
        key: z.string().min(1),
        path: translationSeedItemSchema.shape.path,
        /** Язык правки; по умолчанию украинский (решение 064). `en` — решение 082. */
        lang: z.enum(['uk', 'en']).default('uk'),
        old: z.string().min(1),
        new: z.string().min(1),
      }),
    )
    .min(1),
});

export type TextFixSeed = z.infer<typeof textFixSeedSchema>;
