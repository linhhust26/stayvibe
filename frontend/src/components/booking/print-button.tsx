"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button type="button" variant="outline" onClick={() => window.print()} className="rounded-full px-6 font-semibold print:hidden">
      <Printer className="size-4" /> In xác nhận
    </Button>
  );
}
