"use client";

import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn } from "cn";
import { Square, SquareCheckBig, SquareMinus } from "lucide-react";

export interface CheckboxProps extends CheckboxPrimitive.Root.Props {
  checkIcon?: React.ReactNode;
  indeterminateIcon?: React.ReactNode;
  uncheckIcon?: React.ReactNode;
}

function Checkbox({
  className,
  checkIcon = <SquareCheckBig />,
  indeterminateIcon = <SquareMinus />,
  uncheckIcon = <Square />,
  indeterminate,
  checked,
  ...props
}: CheckboxProps) {
  // Menentukan icon mana yang aktif berdasarkan state saat ini
  let currentIcon = uncheckIcon;
  if (indeterminate) {
    currentIcon = indeterminateIcon;
  } else if (checked) {
    currentIcon = checkIcon;
  }

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      indeterminate={indeterminate}
      checked={checked}
      className={cn(
        "peer relative inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] transition-colors outline-none",
        "group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:ring-0",
        "after:absolute after:-inset-x-3 after:-inset-y-2",
        "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:border-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:border-destructive",

        // Styling saat checked / indeterminate vs unchecked
        // Jika pakai icon Square penuh, kita bisa buat background-nya transparan/netral agar icon-nya yang terlihat
        "text-muted-foreground hover:text-foreground data-checked:text-primary data-indeterminate:text-primary",

        className,
      )}
      {...props}
    >
      <span className="grid place-content-center text-current transition-none [&>svg]:size-4">
        {currentIcon}
      </span>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
