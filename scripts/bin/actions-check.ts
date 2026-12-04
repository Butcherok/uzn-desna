/**
 * Шаг `actions:check` (отчёт 17, Б7; решение 072): действия рабочих процессов
 * закреплены хэшем — правило в `scripts/src/actions/pin.ts`.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { checkWorkflowPins } from '../src/actions/pin.js';

const DIR = '.github/workflows';
const files = (await readdir(DIR)).filter((f) => /\.ya?ml$/.test(f)).sort();
const errors: string[] = [];
let uses = 0;
for (const f of files) {
  const r = checkWorkflowPins(f, await readFile(join(DIR, f), 'utf8'));
  uses += r.uses;
  errors.push(...r.errors);
}
if (uses === 0) {
  console.error(
    `actions:check: в ${DIR} не найдено ни одного «uses:» — проверка ничего не проверила`,
  );
  process.exit(1);
}
if (errors.length > 0) {
  console.error(`actions:check: ${errors.length} нарушений\n${errors.join('\n')}`);
  process.exit(1);
}
console.log(`actions:check: ${uses} действий в ${files.length} файлах закреплены хэшем`);
