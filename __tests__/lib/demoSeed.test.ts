jest.mock('@/lib/database', () => ({ getDatabase: jest.fn() }));

import { buildDemoTasks } from '@/lib/demoSeed';

// Same rule as getTaskStats: completed tasks count in their completion month.
const expenseMonth = (t: ReturnType<typeof buildDemoTasks>[number]) =>
  (t.completed ? t.completedAt : t.dueDate ?? t.createdAt)!.substring(0, 7);

describe('buildDemoTasks', () => {
  const now = new Date(2026, 11, 16, 12, 0);

  it.each(['en', 'hu'] as const)('%s: expenses span this month and the two before', (lang) => {
    const months = new Set(buildDemoTasks(lang, now).filter((t) => t.bill !== null).map(expenseMonth));
    expect([...months].sort()).toEqual(['2026-10', '2026-11', '2026-12']);
  });

  it.each([
    ['en', 'EUR'],
    ['hu', 'HUF'],
  ] as const)('%s: one currency, %s', (lang, currency) => {
    const currencies = new Set(buildDemoTasks(lang, now).filter((t) => t.bill !== null).map((t) => t.billCurrency));
    expect([...currencies]).toEqual([currency]);
  });

  it('repeats expense titles so the category chart stays readable', () => {
    const titles = buildDemoTasks('en', now).filter((t) => t.bill !== null).map((t) => t.title);
    expect(new Set(titles).size).toBeLessThanOrEqual(6);
    expect(titles.filter((t) => t === 'Groceries')).toHaveLength(4);
  });

  it('has pending, overdue and completed tasks', () => {
    const tasks = buildDemoTasks('hu', now);
    const open = tasks.filter((t) => !t.completed);
    expect(open.filter((t) => new Date(t.dueDate!) < now)).toHaveLength(2);
    expect(open.filter((t) => new Date(t.dueDate!) > now).length).toBeGreaterThanOrEqual(6);
    expect(tasks.filter((t) => t.completed).length).toBeGreaterThanOrEqual(5);
  });

  it('never completes a task in the future, even on the first of the month', () => {
    const firstOfMonth = new Date(2026, 2, 1, 7, 0);
    for (const t of buildDemoTasks('en', firstOfMonth).filter((t) => t.completed)) {
      expect(new Date(t.completedAt!).getTime()).toBeLessThan(firstOfMonth.getTime());
    }
  });
});
