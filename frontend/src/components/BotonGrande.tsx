import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Botón táctil (mínimo 56 px de alto) que permite que el texto salte de línea con letra grande. */
export function BotonGrande({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      {...props}
      className={cn(
        "h-auto min-h-14 gap-2.5 rounded-2xl px-6 py-3 text-lg font-semibold whitespace-normal [&_svg]:size-5 [&_svg]:shrink-0",
        className,
      )}
    />
  );
}
