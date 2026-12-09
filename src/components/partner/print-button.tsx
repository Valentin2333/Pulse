"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button
      variant="primary"
      leadingIcon={<Printer aria-hidden="true" />}
      onClick={() => window.print()}
    >
      Print / Save as PDF
    </Button>
  );
}
