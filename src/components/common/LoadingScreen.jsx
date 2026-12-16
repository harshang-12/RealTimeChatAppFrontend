import { Loader2 } from "lucide-react";
import { AppLogo } from "@/components/common/AppLogo";

export function LoadingScreen({ label = "Loading workspace..." }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <AppLogo />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>{label}</span>
      </div>
    </div>
  );
}
