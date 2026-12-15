import CustomerAnalyticsDetail from "@/modules/ccr/components/CustomerAnalyticsDetail";

type PageProps = {
  params: Promise<{ customerId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CustomerAnalyticsDetailPage({ params, searchParams }: PageProps) {
  const [{ customerId }, query] = await Promise.all([params, searchParams]);
  const requestedReturnTo = typeof query.returnTo === "string" ? query.returnTo : "/ccr/customer-analytics";
  const returnTo = requestedReturnTo.startsWith("/ccr/customer-analytics") ? requestedReturnTo : "/ccr/customer-analytics";
  return <CustomerAnalyticsDetail customerId={customerId} returnTo={returnTo} />;
}
