import { forwardRef } from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { cn, getInitials } from "@/lib/utils";

const Avatar = forwardRef(({ className, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(
      "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border/60 bg-muted",
      className
    )}
    {...props}
  />
));
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = forwardRef(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn("aspect-square h-full w-full object-cover", className)}
    {...props}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

const AvatarFallback = forwardRef(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      "flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-xs font-semibold text-white",
      className
    )}
    {...props}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

function UserAvatar({ src, name, className, status, size = "md" }) {
  const sizes = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
    xl: "h-24 w-24 text-2xl",
  };

  const statusColors = {
    online: "bg-emerald-500",
    away: "bg-amber-400",
    busy: "bg-rose-500",
    offline: "bg-slate-400",
  };

  return (
    <div className="relative inline-flex shrink-0">
      <Avatar className={cn(sizes[size], className)}>
        {src ? <AvatarImage src={src} alt={name || "User"} /> : null}
        <AvatarFallback className={size === "xl" ? "text-2xl" : undefined}>
          {getInitials(name)}
        </AvatarFallback>
      </Avatar>
      {status && (
        <span
          className={cn(
            "absolute bottom-0 right-0 block rounded-full ring-2 ring-card",
            size === "xl" ? "h-4 w-4" : "h-2.5 w-2.5",
            statusColors[status] || statusColors.offline
          )}
        />
      )}
    </div>
  );
}

export { Avatar, AvatarImage, AvatarFallback, UserAvatar };
