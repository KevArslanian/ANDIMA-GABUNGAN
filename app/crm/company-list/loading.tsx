import { TablePageSkeleton } from "@/modules/crm/components/ui/Skeleton";

export default function CompanyListLoading() {
  return <TablePageSkeleton columns={7} hasAction />;
}
