import { FriendlyError } from "@/components/shared/Notices";

export default function NotFound() {
  return (
    <main className="flex-1 px-5 py-24">
      <FriendlyError code="not_found" message="This page wandered off into the snow. Let's get you back to the workshop." />
    </main>
  );
}
