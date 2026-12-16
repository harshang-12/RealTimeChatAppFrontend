import {
  Check,
  CheckSquare,
  CornerUpRight,
  FileText,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { cn, formatMessageTime, getMediaUrl } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

function isMessageEdited(msg) {
  if (msg.isEdited) return true;
  if (!msg.updatedAt || !msg.createdAt) return false;
  return new Date(msg.updatedAt).getTime() - new Date(msg.createdAt).getTime() > 1000;
}

function isEmojiOnly(text = "") {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 16) return false;
  return (
    /^(?:\p{Extended_Pictographic}|\u200D|\uFE0F|\s)+$/u.test(trimmed) &&
    /\p{Extended_Pictographic}/u.test(trimmed)
  );
}

export function MessageBubble({
  message,
  friend,
  isSent,
  isSelected,
  isEditing,
  isActive,
  isSelectionMode,
  editText,
  onEditTextChange,
  onToggleActive,
  onToggleSelect,
  onStartSelection,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onForward,
  onDelete,
}) {
  const isTextMessage = !message.messageType || message.messageType === "text";
  const showHoverActions = !isSelectionMode && !isEditing && Boolean(message._id);
  const edited = isMessageEdited(message);

  return (
    <div
      onClick={() => {
        if (isSelectionMode && message._id) {
          onToggleSelect(message._id);
        }
      }}
      className={cn(
        "flex w-full items-center gap-2 rounded-xl px-1.5 py-0.5 transition-colors",
        isSent ? "justify-end" : "justify-start",
        isSelected && "bg-primary/10",
        isSelectionMode && message._id && "cursor-pointer hover:bg-primary/5"
      )}
    >
      {/* Left Selection Checkbox for received messages */}
      {isSelectionMode && !isSent && message._id && (
        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggleSelect(message._id)}
            aria-label="Select message"
          />
        </div>
      )}

      {!isSent && (
        <UserAvatar
          src={getMediaUrl(friend?.avatar)}
          name={friend?.name || friend?.username}
          size="xs"
          className="self-end"
        />
      )}

      <div
        className={cn(
          "group relative flex items-center",
          isSelectionMode ? "max-w-[calc(75%-28px)]" : "max-w-[75%] sm:max-w-[68%]",
          isSent ? "justify-end" : "justify-start"
        )}
      >
        {/* Floating Hover Action Pill */}
        {showHoverActions && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "absolute top-1/2 z-20 -translate-y-1/2 transition-opacity duration-150",
              isSent ? "right-full pr-2" : "left-full pl-2",
              isActive
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
            )}
          >
            <div className="flex items-center gap-0.5 whitespace-nowrap rounded-xl border bg-popover/95 p-1 shadow-lg backdrop-blur-md">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onStartSelection(message._id)}
                className="h-7 px-2 text-muted-foreground hover:text-foreground"
                aria-label="Select message"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Select</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onForward([message._id])}
                className="h-7 px-2 text-primary hover:bg-primary/10 hover:text-primary"
                aria-label="Forward message"
              >
                <CornerUpRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Forward</span>
              </Button>

              {isSent && isTextMessage && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onStartEdit(message)}
                  className="h-7 px-2 text-blue-600 hover:bg-blue-500/10 dark:text-blue-400"
                  aria-label="Edit message"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
              )}

              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onDelete(message._id)}
                className="h-7 px-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                aria-label="Delete message"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Delete</span>
              </Button>
            </div>
          </div>
        )}

        {/* Message Bubble */}
        <div
          onClick={(e) => {
            if (isSelectionMode || isEditing || !message._id) return;
            if (e.target.closest("a, video, input, button")) return;
            onToggleActive(message._id);
          }}
          className={cn(
            "relative w-full rounded-2xl px-3.5 py-2.5 text-sm shadow-sm transition-shadow",
            isSent
              ? "rounded-br-sm bg-gradient-to-br from-indigo-500 to-blue-600 text-white"
              : "rounded-bl-sm border bg-card text-card-foreground",
            isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
          )}
        >
          {message.isForwarded && (
            <div
              className={cn(
                "mb-1 flex items-center gap-1 text-[11px] italic",
                isSent ? "text-blue-100/90" : "text-muted-foreground"
              )}
            >
              <CornerUpRight className="h-3 w-3" />
              <span>Forwarded</span>
            </div>
          )}

          {isEditing ? (
            <div className="min-w-[190px] space-y-2 sm:min-w-[250px]">
              <Input
                value={editText}
                autoFocus
                onChange={(e) => onEditTextChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onSaveEdit(message);
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    onCancelEdit();
                  }
                }}
                className="h-8 bg-card text-foreground"
              />
              <div className="flex justify-end gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  onClick={onCancelEdit}
                >
                  <X className="h-3 w-3" />
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="xs"
                  onClick={() => onSaveEdit(message)}
                  className="bg-white text-indigo-600 hover:bg-blue-50"
                >
                  <Check className="h-3 w-3" />
                  Save
                </Button>
              </div>
            </div>
          ) : message.messageType === "image" ? (
            <img
              src={getMediaUrl(message.content)}
              alt="Shared attachment"
              className="max-h-64 max-w-[240px] rounded-xl object-cover"
            />
          ) : message.messageType === "video" ? (
            <video
              src={getMediaUrl(message.content)}
              controls
              className="max-h-64 max-w-[240px] rounded-xl"
            />
          ) : message.messageType === "document" ? (
            <a
              href={getMediaUrl(message.content)}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium underline-offset-2 hover:underline",
                isSent ? "bg-white/15 text-white" : "bg-muted text-foreground"
              )}
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span>View Document</span>
            </a>
          ) : (
            <p
              className={cn(
                "whitespace-pre-wrap break-words leading-relaxed",
                isEmojiOnly(message.content) && "text-2xl leading-snug"
              )}
            >
              {message.content}
            </p>
          )}

          {!isEditing && (
            <div
              className={cn(
                "mt-1 flex items-center justify-end gap-1.5 text-[10px]",
                isSent ? "text-blue-100/80" : "text-muted-foreground"
              )}
            >
              {edited && <span className="italic">edited</span>}
              {message.createdAt && (
                <span>{formatMessageTime(message.createdAt)}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Selection Checkbox for sent messages */}
      {isSelectionMode && isSent && message._id && (
        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggleSelect(message._id)}
            aria-label="Select message"
          />
        </div>
      )}
    </div>
  );
}
