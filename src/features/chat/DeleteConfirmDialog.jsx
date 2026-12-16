import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function DeleteConfirmDialog({ deleteTarget, onClose, onConfirm }) {
  const count =
    deleteTarget?.mode === "bulk" ? deleteTarget.messageIds.length : 1;

  return (
    <AlertDialog
      open={Boolean(deleteTarget)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {deleteTarget?.mode === "bulk"
              ? `Delete ${count} selected message${count > 1 ? "s" : ""}?`
              : "Delete this message?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Choose whether to remove this from your view only or delete it for
            everyone in this conversation.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            onClick={() => onConfirm("for_me")}
            className="bg-primary/10 text-primary hover:bg-primary/20"
          >
            Delete for me
          </Button>
          <Button
            variant="destructive"
            onClick={() => onConfirm("for_everyone")}
          >
            Delete for everyone
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
