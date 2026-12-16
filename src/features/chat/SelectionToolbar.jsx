import { CornerUpRight, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function SelectionToolbar({
  selectedCount,
  allSelected,
  totalCount,
  onToggleSelectAll,
  onForwardSelected,
  onDeleteSelected,
  onCancel,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-primary/5 px-3 py-2.5 backdrop-blur-sm sm:px-4">
      <div className="flex items-center gap-2">
        <Badge variant="default">{selectedCount} selected</Badge>
        <Button
          size="xs"
          variant="outline"
          onClick={onToggleSelectAll}
          disabled={totalCount === 0}
        >
          {allSelected ? "Deselect All" : "Select All"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="xs"
          disabled={selectedCount === 0}
          onClick={onForwardSelected}
        >
          <CornerUpRight className="h-3.5 w-3.5" />
          Forward ({selectedCount})
        </Button>

        <Button
          size="xs"
          variant="destructive"
          disabled={selectedCount === 0}
          onClick={onDeleteSelected}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete ({selectedCount})
        </Button>

        <Button size="xs" variant="ghost" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
          Cancel
        </Button>
      </div>
    </div>
  );
}
