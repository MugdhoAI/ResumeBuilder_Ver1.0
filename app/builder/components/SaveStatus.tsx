import { useEffect } from "react";

export function SaveStatusPill({
  isSaving,
  hasUnsavedChanges,
  savedHint,
}: {
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  savedHint?: string;
}) {
  const [label, dotColor] = isSaving
    ? ["Saving...", "bg-sky-400"]
    : hasUnsavedChanges
      ? ["Unsaved changes", "bg-amber-400"]
      : ["All changes saved", "bg-emerald-400"];

  return (
    <span
      title={isSaving || hasUnsavedChanges ? undefined : savedHint}
      className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300"
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dotColor}`} />
      {label}
    </span>
  );
}

export function useUnsavedChangesWarning(hasUnsavedChanges: boolean) {
  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasUnsavedChanges]);
}
