import { Info } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <div className="flex items-start gap-3 rounded-md border border-border bg-surface px-4 py-3 text-small text-muted-foreground">
      <Info size={14} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" />
      <p>
        Smart Blood AI provides informational analysis based on your data, not medical
        advice. Always consult a healthcare provider for medical decisions.
      </p>
    </div>
  );
}
