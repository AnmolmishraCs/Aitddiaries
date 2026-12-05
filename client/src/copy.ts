import { copySchema } from '@aitd/shared';
import copyRaw from '@content/copy.json?raw';

const copy = copySchema.parse(JSON.parse(copyRaw));

/** Look up a UI string. Placeholders like {count} are replaced from `vars`. Missing keys return the key. */
export function t(key: string, vars: Record<string, string | number> = {}): string {
  const text = copy[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_match, name: string) => String(vars[name] ?? `{${name}}`));
}

/** Fill every [data-copy="key"] element. Uses textContent only, never innerHTML. */
export function applyCopy(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-copy]').forEach((el) => {
    el.textContent = t(el.dataset.copy ?? '');
  });
}
