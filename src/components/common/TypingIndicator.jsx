export function TypingIndicator() {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border bg-card px-3.5 py-2.5 shadow-sm">
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-bounce [animation-delay:0ms]" />
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-bounce [animation-delay:150ms]" />
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-bounce [animation-delay:300ms]" />
    </div>
  );
}
