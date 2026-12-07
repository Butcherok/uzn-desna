/**
 * Шаг `contrast:check` (ТЗ 11.3, п. 1; дизайн-система, раздел 3; решение 024):
 * контраст пар «цвет / фон», которые реально встречаются в `components.css`,
 * считается по обоим наборам токенов — светлому и тёмному.
 *
 * Значения читаются из `tokens.css`, а не дублируются здесь: правка цвета
 * в токенах сразу проверяется. Светлый набор — блок `:root, .site-footer`,
 * тёмный — блок `@media screen and (prefers-color-scheme: dark)`.
 *
 * Пороги WCAG 2.1: текст — 4,5:1, границы элементов управления, иконки,
 * контур фокуса — 3:1. Пары подвала проверяются
 * только по светлому набору: в тёмной теме эти области его сохраняют.
 *
 * Повышенный контраст (`prefers-contrast: more`, решение 054) — ещё два
 * набора, светлый и тёмный, с порогами строже: текст 7:1 (WCAG 1.4.6),
 * границы и иконки 4,5:1. В подвале этого режима `--c-sand` своё.
 *
 * Тема по выбору кнопкой (решение 058) — те же наборы вторым правилом;
 * шаг сверяет, что копии совпадают.
 *
 * Подвал (решение 079): фон — свой токен `--c-foot`, в тёмной теме темнее
 * страницы; цвета текста в нём — светлый набор. Его пары считаются против
 * `--c-foot` каждого набора.
 *
 * Лозунг на баннере (решение 079; ТЗ 4.1): буквы `--c-ink` своей темы на
 * кадре под подложкой `--hero-veil` с непрозрачностью 0,55 — столько её под
 * любой строкой лозунга. Проверяются все пиксели верхних 30 % кадра на всю
 * ширину: ниже лозунг не опускается ни на одной ширине. Заменили баннер —
 * шаг пересчитает сам.
 */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const TOKENS = 'site/src/styles/tokens.css';
const TEXT = 4.5;
const UI = 3;
/** Пороги режима повышенного контраста */
const MORE = { [TEXT]: 7, [UI]: 4.5 };

/** [цвет, фон, порог, где встречается] — пары страницы, оба набора. */
const PAGE = [
  ['ink', 'bg', TEXT, 'основной текст'],
  ['ink', 'surface', TEXT, 'текст в карточке'],
  ['ink', 'pale', TEXT, 'метка, hover, текущий пункт меню'],
  ['deep', 'bg', TEXT, 'второстепенный текст'],
  ['deep', 'surface', TEXT, 'второстепенный текст в карточке, иконка телефона'],
  ['deep', 'pale', TEXT, 'подпись в блоке цифр'],
  ['mid', 'bg', TEXT, 'ссылка'],
  ['mid', 'surface', TEXT, 'ссылка в карточке'],
  ['mid', 'pale', TEXT, 'ссылка-карточка при наведении'],
  ['surface', 'deep', TEXT, 'главная кнопка'],
  ['surface', 'ink', TEXT, 'главная кнопка при наведении'],
  ['ink', 'mint', TEXT, 'акцентная кнопка'],
  ['surface', 'alert', TEXT, 'плашка аварийного сценария'],
  ['olive', 'bg', UI, 'граница элемента управления'],
  ['olive', 'surface', UI, 'граница элемента управления в карточке'],
  ['alert', 'surface', UI, 'граница аварийного сценария'],
  ['ink', 'bg', UI, 'контур фокуса'],
  ['ink', 'surface', UI, 'контур фокуса в карточке'],
  ['mid', 'pale', UI, 'метка текущего пункта меню'],
  ['deep', 'bg', UI, 'знак: круг на фоне шапки'],
  ['mint', 'deep', UI, 'знак: дерево на круге'],
];

/** Пары тёмной поверхности подвала — только светлый набор. */
const DEEP_SURFACE = [
  ['bg', 'deep', TEXT, 'текст и ссылки подвала'],
  ['bg', 'deep', TEXT, 'текущий язык на подложке переключателя (решение 057)'],
  ['deep', 'surface', UI, 'подложка переключателя языка на его фоне'],
  ['mint', 'deep', TEXT, 'ссылка подвала при наведении'],
  ['sand', 'deep', TEXT, 'подпись-часы и примечание подвала'],
  ['bg', 'deep', UI, 'контур фокуса на тёмной поверхности'],
  ['mint', 'deep', UI, 'граница и иконка телефона в подвале'],
];

/** Значения `--c-*: #RRGGBB` из куска CSS. */
function readColors(block) {
  const out = {};
  for (const m of block.matchAll(/--c-([a-z-]+):\s*(#[0-9A-Fa-f]{6})\b/g)) out[m[1]] = m[2];
  return out;
}

/** Тело блока `{ … }`, начинающегося после `start`, с учётом вложенных скобок. */
function blockAfter(css, start) {
  const at = css.indexOf(start);
  if (at < 0) return null;
  let i = css.indexOf('{', at);
  const from = i + 1;
  for (let depth = 1; depth > 0;) {
    i += 1;
    if (i >= css.length) return null;
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') depth -= 1;
  }
  return css.slice(from, i);
}

function luminance(hex) {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = ch.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const css = (await readFile(TOKENS, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
const lightBlock = blockAfter(css, ':root,');
const darkBlock = blockAfter(css, '@media screen and (prefers-color-scheme: dark)');
if (!lightBlock || !darkBlock) {
  console.error(`contrast:check: в ${TOKENS} не найден светлый или тёмный блок цветов`);
  process.exit(1);
}
const light = readColors(lightBlock);
const dark = { ...light, ...readColors(darkBlock) };

const moreBlock = blockAfter(css, '@media screen and (prefers-contrast: more) {');
const moreDarkBlock = blockAfter(
  css,
  '@media screen and (prefers-contrast: more) and (prefers-color-scheme: dark)',
);
if (!moreBlock || !moreDarkBlock) {
  console.error(`contrast:check: в ${TOKENS} не найдены блоки повышенного контраста`);
  process.exit(1);
}
/** Первый блок — `:root:not([data-theme="dark"]), .site-footer`; дальше — поправки подвала */
const moreRoot = blockAfter(moreBlock, '.site-footer');
const footerAt = moreBlock.lastIndexOf('.site-footer {');
const moreFooter = footerAt < 0 ? null : blockAfter(moreBlock.slice(footerAt), '.site-footer');
const moreLight = readColors(moreRoot ?? '');
const moreLightFooter = { ...moreLight, ...readColors(moreFooter ?? '') };
const moreDark = { ...moreLight, ...readColors(moreDarkBlock) };

/**
 * Тема по выбору кнопкой (решение 058): тёмный набор и тёмный повышенный
 * подключаются вторым правилом `:root[data-theme="dark"]` с теми же
 * значениями. Расхождение двух копий — ошибка: выбор кнопкой и настройка
 * системы дали бы разные цвета.
 */
const declarations = (block) =>
  [...(block ?? '').matchAll(/(--[a-z-]+|color-scheme):\s*([^;]+);/g)]
    .map((m) => `${m[1]}: ${m[2].trim()}`)
    .sort()
    .join('\n');
const PICKED = ':root[data-theme="dark"] {';
const pickedDark = blockAfter(css, PICKED);
const pickedMoreDark = blockAfter(css.slice(css.lastIndexOf(PICKED)), PICKED);
const twins = [
  ['тёмная', darkBlock, pickedDark],
  ['контраст тёмн', moreDarkBlock, pickedMoreDark],
];
/** Пары подвала против его фона `--c-foot`; подложка языка в подвале не бывает */
const FOOT = DEEP_SURFACE.filter(([, bg]) => bg === 'deep').map(([fg, , min, where]) => [
  fg,
  'foot',
  min,
  where,
]);
const stricter = (pairs) => pairs.map(([fg, bg, min, where]) => [fg, bg, MORE[min], where]);

let failed = 0;
for (const [name, system, picked] of twins) {
  if (!picked || css.indexOf(PICKED) === css.lastIndexOf(PICKED)) {
    console.error(`✗ ${name}: нет набора по выбору кнопкой (${PICKED})`);
    failed += 1;
  } else if (declarations(system) !== declarations(picked)) {
    console.error(`✗ ${name}: набор по выбору кнопкой отличается от набора по системе`);
    failed += 1;
  } else console.log(`✓ ${name.padEnd(13)} набор по выбору кнопкой совпадает с набором по системе`);
}
const check = (setName, set, pairs) => {
  for (const [fg, bg, min, where] of pairs) {
    if (!set[fg] || !set[bg]) {
      console.error(`✗ ${setName}: нет токена --c-${set[fg] ? bg : fg}`);
      failed += 1;
      continue;
    }
    const r = ratio(set[fg], set[bg]);
    const ok = r >= min;
    if (!ok) failed += 1;
    const line = `${ok ? '✓' : '✗'} ${setName.padEnd(13)} ${r.toFixed(2).padStart(5)}:1 ≥ ${min}  --c-${fg} / --c-${bg} — ${where}`;
    (ok ? console.log : console.error)(line);
  }
};

check('светлая', light, [...PAGE, ...DEEP_SURFACE]);
check('тёмная', dark, PAGE);
check('контраст свет', moreLight, stricter(PAGE));
check('контраст свет', moreLightFooter, stricter(DEEP_SURFACE));
check('контраст тёмн', moreDark, stricter(PAGE));
check('тёмная', { ...light, foot: dark.foot }, FOOT);
check('контраст тёмн', { ...moreLightFooter, foot: moreDark.foot }, stricter(FOOT));

/** Лозунг на баннере: доля высоты кадра под лозунгом и непрозрачность подложки */
const SLOGAN_BAND = 0.3;
const VEIL_ALPHA = 0.55;
const veils = [...css.matchAll(/--hero-veil:\s*(\d+)\s+(\d+)\s+(\d+)\s*;/g)].map((m) =>
  m.slice(1, 4).map(Number),
);
const hex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
const frames = [
  ['дневной кадр', 'media/banner/banner-day.png', light.ink, veils[0]],
  ['ночной кадр', 'media/banner/banner-night.png', dark.ink, veils[1]],
];
for (const [name, file, ink, veil] of frames) {
  if (!veil) {
    console.error(`✗ ${name}: в ${TOKENS} нет --hero-veil`);
    failed += 1;
    continue;
  }
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rows = Math.round(info.height * SLOGAN_BAND);
  let worst = Infinity;
  for (let i = 0; i < rows * info.width * 3; i += 3) {
    const px = [0, 1, 2].map((k) => data[i + k] * (1 - VEIL_ALPHA) + veil[k] * VEIL_ALPHA);
    worst = Math.min(worst, ratio(ink, hex(px)));
  }
  const ok = worst >= TEXT;
  if (!ok) failed += 1;
  (ok ? console.log : console.error)(
    `${ok ? '✓' : '✗'} лозунг        ${worst.toFixed(2).padStart(5)}:1 ≥ ${TEXT}  --c-ink на ${name}, худший пиксель верхних ${SLOGAN_BAND * 100} %`,
  );
}

if (failed) {
  console.error(`\ncontrast:check: ${failed} пар(ы) ниже порога`);
  process.exit(1);
}
console.log('\ncontrast:check: все пары проходят в обеих темах и в режиме повышенного контраста');
