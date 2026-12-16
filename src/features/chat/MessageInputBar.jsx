import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Loader2, Paperclip, Send, Smile } from "lucide-react";

const EmojiPicker = lazy(() => import("emoji-picker-react"));
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function MessageInputBar({
  value,
  uploading,
  onChange,
  onSend,
  onFileSelect,
}) {
  const { theme } = useAuth();
  const [showPicker, setShowPicker] = useState(false);

  const fileInputRef = useRef(null);
  const inputRef = useRef(null);
  const pickerWrapperRef = useRef(null);

  useEffect(() => {
    if (!showPicker) return undefined;

    const handleClickOutside = (e) => {
      if (
        pickerWrapperRef.current &&
        !pickerWrapperRef.current.contains(e.target)
      ) {
        setShowPicker(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setShowPicker(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showPicker]);

  const handleEmojiClick = (emojiData) => {
    const emoji = emojiData?.emoji || "";
    if (!emoji) return;

    const inputEl = inputRef.current;
    const start = inputEl?.selectionStart ?? value.length;
    const end = inputEl?.selectionEnd ?? value.length;
    const nextValue = value.slice(0, start) + emoji + value.slice(end);
    onChange(nextValue);

    requestAnimationFrame(() => {
      if (!inputRef.current) return;
      inputRef.current.focus();
      const cursorPos = start + emoji.length;
      inputRef.current.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowPicker(false);
    onSend();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative flex shrink-0 items-center gap-2 border-t bg-card/95 p-3 backdrop-blur-md sm:px-4"
    >
      {/* Emoji Picker Popover */}
      <div ref={pickerWrapperRef} className="relative flex items-center gap-1.5">
        {showPicker && (
          <div className="absolute bottom-full left-0 z-30 mb-3 overflow-hidden rounded-2xl border bg-popover shadow-2xl">
            <Suspense
              fallback={
                <div className="flex h-[390px] w-[320px] items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </div>
              }
            >
              <EmojiPicker
                theme={theme === "dark" ? "dark" : "light"}
                onEmojiClick={handleEmojiClick}
                width={320}
                height={390}
                searchPlaceholder="Search emojis..."
                lazyLoadEmojis
              />
            </Suspense>
          </div>
        )}

        <Button
          type="button"
          variant={showPicker ? "secondary" : "outline"}
          size="icon"
          onClick={() => setShowPicker((prev) => !prev)}
          aria-label="Toggle emoji picker"
          className={cn(
            "shrink-0 rounded-xl",
            showPicker && "bg-primary/10 text-primary hover:bg-primary/15"
          )}
        >
          <Smile className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach file"
          className="shrink-0 rounded-xl"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          ) : (
            <Paperclip className="h-4 w-4" />
          )}
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/*,video/*,application/pdf"
        onChange={onFileSelect}
      />

      <Input
        ref={inputRef}
        placeholder="Write a message..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 flex-1 rounded-xl bg-muted/50"
      />

      <Button
        type="submit"
        size="icon"
        disabled={!value.trim()}
        aria-label="Send message"
        className="shrink-0 rounded-xl bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-sm hover:from-indigo-600 hover:to-blue-700"
      >
        <Send className="h-4 w-4" />
      </Button>
    </form>
  );
}
