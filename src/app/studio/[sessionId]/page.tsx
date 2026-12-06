import { Suspense } from "react";
import type { Metadata } from "next";
import { StudioExperience } from "@/components/templates/StudioExperience";
import { PageLoading } from "@/components/shared/PageLoading";

export const metadata: Metadata = { title: "Design your Christmas photo strip" };

async function Studio({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <StudioExperience sessionId={sessionId} />;
}

export default function StudioPage(props: PageProps<"/studio/[sessionId]">) {
  return (
    <Suspense fallback={<PageLoading label="Opening Santa's design studio…" />}>
      <Studio params={props.params} />
    </Suspense>
  );
}
