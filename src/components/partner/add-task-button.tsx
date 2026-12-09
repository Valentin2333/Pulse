"use client";

import { Plus } from "lucide-react";
import { useShell } from "@/components/shell/shell-context";
import { Button, type ButtonProps } from "@/components/ui/button";

/** Opens the global New task dialog prefilled with this account. */
export function AddTaskButton({
  partnerId,
  title,
  dueDate,
  label = "Add task",
  ...rest
}: Omit<ButtonProps, "onClick" | "title"> & {
  partnerId: string;
  title?: string;
  dueDate?: string;
  label?: string;
}) {
  const { openNewTask } = useShell();
  return (
    <Button
      leadingIcon={<Plus aria-hidden="true" />}
      onClick={() => openNewTask({ partnerId, title, dueDate })}
      {...rest}
    >
      {label}
    </Button>
  );
}
