/**
 * Demo data for recording the promo videos (docs/demo-video-plan.md §2.3).
 *
 * seedDemoData() replaces every task on the device with a fixed set in one
 * language: pending tasks over the next two weeks, two overdue, and expenses
 * completed across the last three calendar months, so the dashboard's monthly
 * bars and category pie have something to show without changing the phone's
 * date. Rows are inserted directly, so no reminders are scheduled.
 */
import { getDatabase } from '@/lib/database';
import type { TaskPriority } from '@/types/task';

export type DemoLanguage = 'en' | 'hu';

export interface DemoTask {
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  reminderTimes: number[];
  bill: number | null;
  billCurrency: string | null;
  createdAt: string;
}

type Text = { en: string; hu: string };
type Money = { en: number; hu: number };

interface Spec {
  title: Text;
  description?: Text;
  priority: TaskPriority;
  /** Pending or overdue: days from today and the time of day. */
  due?: { days: number; hour: number; minute?: number };
  /** Completed: calendar months back (0 = this month) and day of that month. */
  done?: { monthsBack: number; day: number; hour: number };
  reminders?: number[];
  bill?: Money;
}

const PENDING: Spec[] = [
  {
    title: { en: 'Plumber visit', hu: 'Jön a vízszerelő' },
    description: { en: 'The kitchen tap is dripping.', hu: 'Csöpög a konyhai csap.' },
    priority: 'high',
    due: { days: 1, hour: 10 },
    reminders: [60],
  },
  {
    title: { en: 'Call Anna about the weekend', hu: 'Anna felhívása a hétvége miatt' },
    priority: 'low',
    due: { days: 2, hour: 18 },
  },
  {
    title: { en: 'Dentist appointment', hu: 'Fogorvosi időpont' },
    description: { en: 'Check-up and cleaning.', hu: 'Ellenőrzés és fogkőeltávolítás.' },
    priority: 'medium',
    due: { days: 3, hour: 9, minute: 30 },
    reminders: [1440],
  },
  {
    title: { en: 'Pick up dry cleaning', hu: 'Ruhák elhozása a tisztítóból' },
    priority: 'medium',
    due: { days: 4, hour: 17 },
  },
  {
    title: { en: 'Renew car insurance', hu: 'Kötelező biztosítás megújítása' },
    priority: 'urgent',
    due: { days: 6, hour: 12 },
  },
  {
    title: { en: 'Team presentation', hu: 'Csapatprezentáció' },
    description: { en: 'Slides for the quarterly review.', hu: 'Diák a negyedéves áttekintéshez.' },
    priority: 'high',
    due: { days: 8, hour: 11 },
  },
  {
    title: { en: 'Book the summer holiday', hu: 'Nyári szabadság lefoglalása' },
    priority: 'low',
    due: { days: 12, hour: 20 },
  },
];

const OVERDUE: Spec[] = [
  {
    title: { en: 'Pay the parking fine', hu: 'Parkolási bírság befizetése' },
    priority: 'urgent',
    due: { days: -1, hour: 12 },
  },
  {
    title: { en: 'Return library books', hu: 'Könyvtári könyvek visszavitele' },
    priority: 'medium',
    due: { days: -3, hour: 16 },
  },
];

// Repeated titles on purpose: "Billing by Category" groups by title.
const GROCERIES: Text = { en: 'Groceries', hu: 'Bevásárlás' };
const FUEL: Text = { en: 'Fuel', hu: 'Tankolás' };
const ELECTRICITY: Text = { en: 'Electricity bill', hu: 'Villanyszámla' };

const COMPLETED: Spec[] = [
  // Two months ago
  { title: GROCERIES, priority: 'medium', done: { monthsBack: 2, day: 4, hour: 18 }, bill: { en: 64.2, hu: 21500 } },
  { title: FUEL, priority: 'low', done: { monthsBack: 2, day: 9, hour: 8 }, bill: { en: 58, hu: 24000 } },
  { title: ELECTRICITY, priority: 'high', done: { monthsBack: 2, day: 12, hour: 19 }, bill: { en: 72.4, hu: 18900 } },
  {
    title: { en: 'Car service', hu: 'Autószerviz' },
    description: { en: 'Oil change and new wipers.', hu: 'Olajcsere és új ablaktörlők.' },
    priority: 'medium',
    done: { monthsBack: 2, day: 20, hour: 15 },
    bill: { en: 145, hu: 52000 },
  },
  // Last month
  { title: GROCERIES, priority: 'medium', done: { monthsBack: 1, day: 3, hour: 17 }, bill: { en: 71.85, hu: 23800 } },
  { title: FUEL, priority: 'low', done: { monthsBack: 1, day: 8, hour: 7 }, bill: { en: 61.3, hu: 25500 } },
  { title: ELECTRICITY, priority: 'high', done: { monthsBack: 1, day: 12, hour: 20 }, bill: { en: 79.9, hu: 21300 } },
  { title: GROCERIES, priority: 'medium', done: { monthsBack: 1, day: 18, hour: 18 }, bill: { en: 38.1, hu: 12400 } },
  {
    title: { en: 'Birthday present for Tom', hu: 'Születésnapi ajándék Tamásnak' },
    priority: 'medium',
    done: { monthsBack: 1, day: 24, hour: 13 },
    bill: { en: 35, hu: 12000 },
  },
  // This month (clamped to before today)
  { title: GROCERIES, priority: 'medium', done: { monthsBack: 0, day: 2, hour: 18 }, bill: { en: 58.4, hu: 19600 } },
  { title: FUEL, priority: 'low', done: { monthsBack: 0, day: 5, hour: 8 }, bill: { en: 49.7, hu: 22000 } },
  { title: ELECTRICITY, priority: 'high', done: { monthsBack: 0, day: 10, hour: 19 }, bill: { en: 84.2, hu: 23100 } },
  {
    title: { en: 'Send a card to Grandma', hu: 'Képeslap Nagymamának' },
    priority: 'low',
    done: { monthsBack: 0, day: 13, hour: 10 },
  },
];

const CURRENCY: Record<DemoLanguage, string> = { en: 'EUR', hu: 'HUF' };
const DAY = 24 * 60 * 60 * 1000;

function dueDate(now: Date, due: NonNullable<Spec['due']>): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + due.days, due.hour, due.minute ?? 0);
}

/** A completion date in an earlier month, or earlier this month but never after `now`. */
function completedDate(now: Date, done: NonNullable<Spec['done']>): Date {
  if (done.monthsBack === 0) {
    const day = Math.min(done.day, now.getDate());
    const date = new Date(now.getFullYear(), now.getMonth(), day, done.hour);
    // Early in the month the clamped day can be today: keep it in the past.
    return date.getTime() < now.getTime() ? date : new Date(now.getTime() - 60 * 60 * 1000);
  }
  const lastDay = new Date(now.getFullYear(), now.getMonth() - done.monthsBack + 1, 0).getDate();
  return new Date(now.getFullYear(), now.getMonth() - done.monthsBack, Math.min(done.day, lastDay), done.hour);
}

/** The demo task set for one language, with dates relative to `now`. */
export function buildDemoTasks(lang: DemoLanguage, now: Date = new Date()): DemoTask[] {
  const toTask = (spec: Spec, index: number): DemoTask => {
    const due = spec.due ? dueDate(now, spec.due) : null;
    const completedAt = spec.done ? completedDate(now, spec.done) : null;
    // Completed tasks were created two days before they were done; open ones
    // over the last few days, so the list (newest first) looks lived in.
    const createdAt = completedAt
      ? new Date(completedAt.getTime() - 2 * DAY)
      : new Date(now.getTime() - (index + 1) * 5 * 60 * 60 * 1000);
    return {
      title: spec.title[lang],
      description: spec.description?.[lang] ?? null,
      priority: spec.priority,
      dueDate: (due ?? completedAt)?.toISOString() ?? null,
      completed: Boolean(completedAt),
      completedAt: completedAt?.toISOString() ?? null,
      reminderTimes: spec.reminders ?? [],
      bill: spec.bill ? spec.bill[lang] : null,
      billCurrency: spec.bill ? CURRENCY[lang] : null,
      createdAt: createdAt.toISOString(),
    };
  };

  return [...COMPLETED, ...OVERDUE, ...PENDING].map(toTask);
}

/**
 * Delete every task and recurring series, then insert the demo set.
 * Returns the number of tasks inserted.
 */
export async function seedDemoData(lang: DemoLanguage): Promise<number> {
  const db = await getDatabase();
  const tasks = buildDemoTasks(lang);

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM tasks');
    await db.runAsync('DELETE FROM recurrence_series');
    for (const task of tasks) {
      await db.runAsync(
        `INSERT INTO tasks (
          title, description, completed, priority, dueDate, reminderTimes,
          bill, billCurrency, completedAt, recurrenceException, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        [
          task.title,
          task.description,
          task.completed ? 1 : 0,
          task.priority,
          task.dueDate,
          JSON.stringify(task.reminderTimes),
          task.bill,
          task.billCurrency,
          task.completedAt,
          task.createdAt,
          task.createdAt,
        ]
      );
    }
  });

  return tasks.length;
}
