// Susunan notifikasi lonceng CCR (Customer Credit Risk). Modul murni: tanpa akses database dan tanpa import
// runtime ber-alias, supaya bisa diuji langsung dengan `npm run test:ccr`. Data diambil di
// modules/ccr/lib/server/notificationSources.ts.

export type CcrNotificationKind = "overdue" | "promise_due" | "promise_missed" | "payment";

export type OverdueBucket = 1 | 31 | 61;

export interface CcrNotification {
  id: string;
  kind: CcrNotificationKind;
  invoiceNumber: string;
  customerName: string;
  amount: number | null;
  /** YYYY-MM-DD, dipakai untuk urutan dan tampilan. */
  date: string;
  bucket?: OverdueBucket;
  daysOverdue?: number;
  href: string;
}

export interface NotificationSources {
  overdue: { invoiceNumber: string; customerName: string; dueDate: string; amount: number }[];
  /** Log tindak lanjut terbaru per faktur yang punya tanggal janji bayar. */
  promises: { invoiceNumber: string; customerName: string; promiseDate: string; status: string }[];
  payments: {
    paymentId: string;
    invoiceNumber: string;
    customerId: string;
    customerName: string;
    amount: number;
    createdAt: string;
  }[];
  /** Nomor faktur yang sudah lunas/selesai (huruf kecil). */
  settledInvoices: string[];
}

export const MAX_NOTIFICATIONS = 20;
const PAYMENT_WINDOW_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const BUCKETS: readonly OverdueBucket[] = [61, 31, 1];

function dayNumber(date: string) {
  return Math.floor(Date.parse(`${date.slice(0, 10)}T00:00:00.000Z`) / MS_PER_DAY);
}

function addDays(date: string, days: number) {
  return new Date((dayNumber(date) + days) * MS_PER_DAY).toISOString().slice(0, 10);
}

function isValidDate(date: string | null | undefined): date is string {
  return typeof date === "string" && Number.isFinite(Date.parse(`${date.slice(0, 10)}T00:00:00.000Z`));
}

/** Bucket umur piutang: 1–30 hari → 1, 31–60 → 31, ≥ 61 → 61, belum lewat jatuh tempo → null. */
export function overdueBucket(daysOverdue: number): OverdueBucket | null {
  return BUCKETS.find((bucket) => daysOverdue >= bucket) ?? null;
}

export function buildCcrNotifications(sources: NotificationSources, today: string): CcrNotification[] {
  const todayNumber = dayNumber(today);
  const settled = new Set(sources.settledInvoices.map((invoice) => invoice.trim().toLowerCase()));
  const isSettled = (invoice: string) => settled.has(invoice.trim().toLowerCase());
  const items: CcrNotification[] = [];

  for (const row of sources.overdue) {
    if (!isValidDate(row.dueDate) || isSettled(row.invoiceNumber)) continue;
    const daysOverdue = todayNumber - dayNumber(row.dueDate);
    const bucket = overdueBucket(daysOverdue);
    if (!bucket) continue;
    items.push({
      id: `overdue-${bucket}-${row.invoiceNumber}`,
      kind: "overdue",
      invoiceNumber: row.invoiceNumber,
      customerName: row.customerName,
      amount: row.amount,
      date: addDays(row.dueDate, bucket),
      bucket,
      daysOverdue,
      href: "/ccr/overdue-alert",
    });
  }

  for (const row of sources.promises) {
    if (!isValidDate(row.promiseDate) || isSettled(row.invoiceNumber)) continue;
    if (row.status.trim().toLowerCase() === "completed") continue;
    const promiseNumber = dayNumber(row.promiseDate);
    if (promiseNumber > todayNumber) continue;
    const state = promiseNumber === todayNumber ? "due" : "missed";
    const promiseDate = row.promiseDate.slice(0, 10);
    items.push({
      id: `promise-${row.invoiceNumber}-${promiseDate}-${state}`,
      kind: state === "due" ? "promise_due" : "promise_missed",
      invoiceNumber: row.invoiceNumber,
      customerName: row.customerName,
      amount: null,
      date: promiseDate,
      href: `/ccr/overdue-alert/${encodeURIComponent(row.invoiceNumber)}/edit`,
    });
  }

  for (const row of sources.payments) {
    if (!isValidDate(row.createdAt)) continue;
    const age = todayNumber - dayNumber(row.createdAt);
    if (age < 0 || age > PAYMENT_WINDOW_DAYS) continue;
    items.push({
      id: `payment-${row.paymentId}`,
      kind: "payment",
      invoiceNumber: row.invoiceNumber,
      customerName: row.customerName,
      amount: row.amount,
      date: row.createdAt.slice(0, 10),
      href: `/ccr/customer-analytics/${encodeURIComponent(row.customerId)}`,
    });
  }

  return items
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    .slice(0, MAX_NOTIFICATIONS);
}
