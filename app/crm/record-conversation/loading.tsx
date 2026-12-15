import { TablePageSkeleton } from "@/modules/crm/components/ui/Skeleton";

export default function RecordConversationLoading() {
  return <TablePageSkeleton columns={4} filters={2} hasToolbarAction />;
}
