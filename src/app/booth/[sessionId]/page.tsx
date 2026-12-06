import { Suspense } from "react";
import type { Metadata } from "next";
import { BoothExperience } from "@/components/photobooth/BoothExperience";
import { PageLoading } from "@/components/shared/PageLoading";

export const metadata: Metadata = { title: "Our Christmas photobooth" };

async function Booth({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <BoothExperience sessionId={sessionId} />;
}

export default function BoothPage(props: PageProps<"/booth/[sessionId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Booth params={props.params} />
    </Suspense>
  );
}
