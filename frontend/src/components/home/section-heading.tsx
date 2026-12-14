import type { ReactNode } from "react";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function SectionHeading({ eyebrow, title, description, action }: SectionHeadingProps) {
  return (
    <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold tracking-wider text-brand-600 uppercase">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">{title}</h2>
        {description && <p className="mt-3 text-base text-zinc-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
