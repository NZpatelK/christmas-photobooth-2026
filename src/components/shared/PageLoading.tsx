import { TreePine } from "lucide-react";

export function PageLoading({ label = "Opening the photobooth…" }: { label?: string }) {
  return (
    <div className="grid min-h-[70vh] place-items-center text-pine-800">
      <div className="flex flex-col items-center gap-3">
        <TreePine className="h-10 w-10 animate-bounce" />
        <p className="font-display text-lg">{label}</p>
      </div>
    </div>
  );
}
