"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

interface NumberFieldProps extends Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "min" | "max" | "onChange"
> {
  value: number | undefined;
  min?: number;
  max?: number;
  /** Receives `undefined` only when `allowEmpty` is set and the field was cleared. */
  onValueChange: (value: number | undefined) => void;
  allowEmpty?: boolean;
}

/**
 * Number input that keeps what the user is typing. Values in range apply while typing; anything
 * else waits for blur or Enter and is then clamped. Clamping every keystroke would turn the
 * first "1" of "1200" into the minimum.
 */
export function NumberField({
  value,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  onValueChange,
  allowEmpty = false,
  ...props
}: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const typed = Number.parseFloat(draft);
    if (Number.isFinite(typed)) onValueChange(Math.min(max, Math.max(min, Math.round(typed))));
  };

  return (
    <Input
      {...props}
      type="number"
      min={Number.isFinite(min) ? min : undefined}
      max={Number.isFinite(max) ? max : undefined}
      value={draft ?? value ?? ""}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        if (text === "") {
          if (allowEmpty) onValueChange(undefined);
          return;
        }
        const typed = Math.round(Number(text));
        if (Number.isFinite(typed) && typed >= min && typed <= max) onValueChange(typed);
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
    />
  );
}
