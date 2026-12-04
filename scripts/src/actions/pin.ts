/**
 * Правило шага `actions:check` (отчёт 17, Б7; решение 072): каждое действие в
 * `.github/workflows/` закреплено полным хэшем коммита, а не тегом.
 *
 * Тег (`@v7`) владелец действия может перевесить на другой коммит, и рабочий
 * процесс с доступом к секретам выполнит чужой код. Хэш неизменяем. Рядом с
 * хэшем — комментарий с точной версией (`# v7.0.1`): по нему Dependabot
 * присылает обновление и меняет хэш вместе с комментарием.
 *
 * Локальные действия (`./…`) и образы `docker://` проверку проходят: первые
 * лежат в самом репозитории, вторые к теме Б7 не относятся.
 */
const USES = /^\s*(?:-\s*)?uses:\s*['"]?([^'"\s#]+)['"]?\s*(#.*)?$/;
const SHA = /^[^@]+@[0-9a-f]{40}$/;
const VERSION_COMMENT = /^#\s*v\d+\.\d+\.\d+\b/;

export interface PinCheck {
  uses: number;
  errors: string[];
}

/** Проверка текста одного файла рабочего процесса. */
export function checkWorkflowPins(name: string, text: string): PinCheck {
  const errors: string[] = [];
  let uses = 0;
  text.split('\n').forEach((line, i) => {
    const m = USES.exec(line);
    if (!m) return;
    uses += 1;
    const ref = m[1]!;
    const comment = m[2]?.trim();
    if (ref.startsWith('./') || ref.startsWith('docker://')) return;
    const at = `${name}:${i + 1}`;
    if (!SHA.test(ref)) {
      errors.push(`${at}: «${ref}» — не закреплено полным хэшем коммита`);
    } else if (!comment || !VERSION_COMMENT.test(comment)) {
      errors.push(`${at}: «${ref}» — нет комментария с точной версией (# vX.Y.Z)`);
    }
  });
  return { uses, errors };
}
