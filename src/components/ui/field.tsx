import { clsx } from "clsx";
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-zinc-800">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={clsx(
        "min-h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none focus:border-tide focus:ring-2 focus:ring-tide/15",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={clsx(
        "min-h-24 resize-y rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-tide focus:ring-2 focus:ring-tide/15",
        className,
      )}
      {...props}
    />
  );
}
