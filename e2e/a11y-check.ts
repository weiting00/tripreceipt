import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const baseline: Record<string, string[]> = JSON.parse(
  readFileSync(new URL('./a11y-baseline.json', import.meta.url), 'utf8'),
);
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export async function checkA11y(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(tags).analyze();
  const known: string[] = baseline[label as keyof typeof baseline] ?? [];
  const newViolations = results.violations.filter((v) => !known.includes(v.id));
  if (results.violations.length) {
    console.warn(`[a11y 現況] ${label}: ${results.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', ')}`);
  }
  expect(newViolations, `${label} 新增違規: ${newViolations.map((v) => `${v.id} (${v.impact}) ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`).join('; ')}`).toEqual([]);
}
