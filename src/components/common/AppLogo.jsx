import { MessageSquareHeart } from "lucide-react";
import { cn } from "@/lib/utils";

export function AppLogo({ compact = false, className }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
        <MessageSquareHeart className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className="text-base font-bold tracking-tight text-foreground leading-none">
            PulseChat
          </span>
          <span className="text-[11px] font-medium text-muted-foreground mt-0.5">
            Real-time workspace
          </span>
        </div>
      )}
    </div>
  );
}
