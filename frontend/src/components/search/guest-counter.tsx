"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface GuestCounterProps {
  label: string;
  description: string;
  value: number;
  minimum: number;
  maximum: number;
  onChange: (nextValue: number) => void;
}

export function GuestCounter({ label, description, value, minimum, maximum, onChange }: GuestCounterProps) {
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <div>
        <p className="font-semibold text-zinc-900">{label}</p>
        <p className="text-sm text-zinc-500">{description}</p>
      </div>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 rounded-full"
          disabled={value <= minimum}
          onClick={() => onChange(value - 1)}
          aria-label={`Giảm ${label.toLowerCase()}`}
        >
          <Minus className="size-3.5" />
        </Button>
        <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">
          {value}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 rounded-full"
          disabled={value >= maximum}
          onClick={() => onChange(value + 1)}
          aria-label={`Tăng ${label.toLowerCase()}`}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
