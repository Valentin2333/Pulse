"use client";

import { Plus } from "lucide-react";
import { useOptionalShell } from "@/components/shell/shell-context";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";

/** Opens the global "New task" dialog (app shell), optionally prefilled. */
export function NewTaskButton({
  partnerId,
  title,
  dueDate,
  label = "New task",
  variant = "primary",
  size = "md",
  className,
}: {
  partnerId?: string | null;
  title?: string;
  dueDate?: string;
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const shell = useOptionalShell();
  return (
    <Button
      variant={variant}
      size={size}
      leadingIcon={<Plus />}
      disabled={shell === null}
      onClick={() => shell?.openNewTask({ partnerId, title, dueDate })}
      className={className}
      data-testid="new-task-button"
    >
      {label}
    </Button>
  );
}
