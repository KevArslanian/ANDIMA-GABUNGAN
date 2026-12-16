import "server-only";

import { fetchOverdueAlerts } from "@/modules/ccr/lib/overdueApi";
import { prisma } from "@/modules/ccr/lib/prisma";
import type { NotificationSources } from "@/modules/ccr/lib/notifications";

const PAYMENT_LOOKBACK_DAYS = 8;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const toDate = (value: Date) => value.toISOString().slice(0, 10);

/** Data mentah lonceng CCR dari tabel C1 yang sudah ada (tanpa tabel notifikasi baru). */
export async function loadNotificationSources(now = new Date()): Promise<NotificationSources> {
  const [overdueResult, promiseLogs, completedLogs, payments] = await Promise.all([
    // Sumber yang sama dengan halaman Overdue Alert, jadi jumlahnya cocok.
    fetchOverdueAlerts({ onlyOverdue30: false }),
    prisma.c1FollowUpLog.findMany({
      where: { promiseDate: { not: null } },
      select: { invoiceId: true, promiseDate: true, followUpStatus: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.c1FollowUpLog.findMany({
      where: { followUpStatus: { in: ["completed", "COMPLETED"] } },
      select: { invoiceId: true },
    }),
    prisma.c1PaymentTransaction.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - PAYMENT_LOOKBACK_DAYS * MS_PER_DAY) } },
      select: { paymentId: true, invoiceNumber: true, customerId: true, amount: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const customerByInvoice = new Map(
    overdueResult.invoices.map((invoice) => [invoice.invoice_number.trim().toLowerCase(), invoice.customer_name]),
  );

  // Log terbaru per faktur (urutan createdAt menurun, jadi yang pertama ditemui adalah yang terbaru).
  const latestPromise = new Map<string, (typeof promiseLogs)[number]>();
  for (const log of promiseLogs) {
    const key = log.invoiceId.trim().toLowerCase();
    if (!latestPromise.has(key)) latestPromise.set(key, log);
  }

  const paymentCustomerIds = [...new Set(payments.map((payment) => payment.customerId))];
  const customers = paymentCustomerIds.length
    ? await prisma.a1Customer.findMany({
        where: { id: { in: paymentCustomerIds } },
        select: { id: true, companyName: true },
      })
    : [];
  const customerName = new Map(customers.map((customer) => [customer.id, customer.companyName ?? ""]));

  return {
    overdue: overdueResult.invoices.map((invoice) => ({
      invoiceNumber: invoice.invoice_number,
      customerName: invoice.customer_name,
      dueDate: invoice.due_date,
      amount: invoice.amount_overdue,
    })),
    promises: [...latestPromise.values()].map((log) => ({
      invoiceNumber: log.invoiceId,
      customerName: customerByInvoice.get(log.invoiceId.trim().toLowerCase()) ?? "",
      promiseDate: toDate(log.promiseDate!),
      status: log.followUpStatus,
    })),
    payments: payments.map((payment) => ({
      paymentId: payment.paymentId,
      invoiceNumber: payment.invoiceNumber,
      customerId: payment.customerId,
      customerName: customerName.get(payment.customerId) ?? "",
      amount: Number(payment.amount),
      createdAt: payment.createdAt.toISOString(),
    })),
    settledInvoices: completedLogs.map((log) => log.invoiceId.trim().toLowerCase()),
  };
}
