import { BookOpen } from "lucide-react";

export function Logo() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <BookOpen className="size-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 text-xl font-extrabold tracking-tight text-foreground">
        Trámite Fácil
      </span>
    </div>
  );
}
