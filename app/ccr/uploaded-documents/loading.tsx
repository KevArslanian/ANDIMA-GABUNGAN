import Header from "@/modules/ccr/components/Header";
import { UploadedDocumentsFullSkeleton } from "@/modules/ccr/components/skeletons/FullContentSkeletons";

export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Header pageName="Upload Documents" />
      <UploadedDocumentsFullSkeleton isInnerOnly />
    </div>
  );
}
