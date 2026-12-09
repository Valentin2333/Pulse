"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Copies `text` to the clipboard; shows a check for 2 s and announces the result. */
export function CopyButton({
  text,
  label = "Copy",
  what = "Copied",
  iconOnly = false,
  size = "sm",
  variant = "ghost",
  className,
}: {
  text: string;
  /** Visible label (or accessible name when iconOnly). */
  label?: string;
  /** Toast text on success, e.g. "curl command copied". */
  what?: string;
  iconOnly?: boolean;
  size?: "sm" | "md";
  variant?: "ghost" | "secondary";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const onCopy = async () => {
    if (await writeClipboard(text)) {
      setCopied(true);
      toast.success(what);
    } else {
      toast.error("Could not access the clipboard. Select the text and copy it manually.");
    }
  };
  const icon = copied ? (
    <Check className="text-positive" aria-hidden="true" />
  ) : (
    <Copy aria-hidden="true" />
  );
  if (iconOnly) {
    return (
      <IconButton
        aria-label={copied ? "Copied" : label}
        icon={icon}
        size={size}
        variant={variant}
        onClick={onCopy}
        className={className}
      />
    );
  }
  return (
    <Button size={size} variant={variant} leadingIcon={icon} onClick={onCopy} className={className}>
      {copied ? "Copied" : label}
    </Button>
  );
}
