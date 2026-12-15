import Header from "@/modules/ccr/components/Header";
import { SalesOverviewFullSkeleton } from "@/modules/ccr/components/skeletons/FullContentSkeletons";

export default function Loading() {
  return (
    <>
      <Header pageName="Sales Overview" />
      <SalesOverviewFullSkeleton isInnerOnly />
    </>
  );
}
