import { Suspense } from "react";
import type { Metadata } from "next";
import { PreviewExperience } from "@/components/templates/PreviewExperience";
import { PageLoading } from "@/components/shared/PageLoading";

export const metadata: Metadata = { title: "Our Christmas photo strip 🎄" };

async function Preview({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <PreviewExperience sessionId={sessionId} />;
}

export default function PreviewPage(props: PageProps<"/preview/[sessionId]">) {
  return (
    <Suspense fallback={<PageLoading label="Fetching the photo strip…" />}>
      <Preview params={props.params} />
    </Suspense>
  );
}
