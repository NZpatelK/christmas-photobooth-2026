import { Suspense } from "react";
import type { Metadata } from "next";
import { JoinExperience } from "@/components/photobooth/JoinExperience";
import { PageLoading } from "@/components/shared/PageLoading";

export const metadata: Metadata = {
  title: "You're invited to a Christmas photoshoot 🎄",
  description: "Someone is waiting to make Christmas memories with you. Add your photos to their photo strip.",
};

async function Join({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <JoinExperience sessionId={sessionId} />;
}

export default function JoinPage(props: PageProps<"/join/[sessionId]">) {
  return (
    <Suspense fallback={<PageLoading label="Unwrapping your invitation…" />}>
      <Join params={props.params} />
    </Suspense>
  );
}
