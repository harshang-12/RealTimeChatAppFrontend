import { ShieldCheck, Sparkles, Zap } from "lucide-react";
import { AppLogo } from "@/components/common/AppLogo";

const highlights = [
  {
    icon: Zap,
    title: "Instant WebSocket Sync",
    description: "Zero-lag messaging, live typing indicators, and real-time edits.",
  },
  {
    icon: Sparkles,
    title: "Smart Message Controls",
    description: "Forward threads, edit sent texts, and delete for you or everyone.",
  },
  {
    icon: ShieldCheck,
    title: "Private & Authenticated",
    description: "Protected sessions with cookie and token authentication.",
  },
];

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      {/* Showcase Column */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-700 p-10 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <AppLogo compact className="[&_div]:bg-none [&_div]:shadow-none" />
          </div>
          <span className="text-xl font-bold tracking-tight">PulseChat</span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              Modern Real-Time Messaging
            </span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Conversations built for speed and clarity.
            </h1>
            <p className="text-sm leading-relaxed text-blue-100">
              Stay close to your friends with real-time chat, media sharing,
              forwarding, and fine-grained message control.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {highlights.map(({ icon: Icon, title: itemTitle, description }) => (
              <div
                key={itemTitle}
                className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{itemTitle}</p>
                  <p className="text-xs text-blue-100/90">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-blue-100/75">
          PulseChat • Real-time messaging workspace
        </p>
      </div>

      {/* Form Column */}
      <div className="flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="mb-6 lg:hidden">
          <AppLogo />
        </div>

        <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          <div className="mb-6 space-y-1.5 text-center sm:text-left">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
