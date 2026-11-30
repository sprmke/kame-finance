import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { AutomationRunResultTone } from "@/lib/automation-run-summary";

type AutomationRunResultPanelProps = {
  tone: AutomationRunResultTone;
  lines: string[];
};

const TONE_CONFIG: Record<
  AutomationRunResultTone,
  {
    container: string;
    icon: string;
    primary: string;
    secondary: string;
    Icon: LucideIcon;
  }
> = {
  success: {
    container: "bg-tone-success-bg",
    icon: "text-tone-success-fg",
    primary: "text-foreground",
    secondary: "text-muted-foreground",
    Icon: CheckCircle2,
  },
  neutral: {
    container: "bg-muted",
    icon: "text-quiet",
    primary: "text-foreground",
    secondary: "text-muted-foreground",
    Icon: Info,
  },
  warning: {
    container: "bg-tone-warning-bg",
    icon: "text-tone-warning-fg",
    primary: "text-foreground",
    secondary: "text-muted-foreground",
    Icon: AlertTriangle,
  },
  error: {
    container: "bg-tone-danger-bg",
    icon: "text-tone-danger-fg",
    primary: "text-tone-danger-fg",
    secondary: "text-tone-danger-fg/90",
    Icon: AlertCircle,
  },
};

export function AutomationRunResultPanel({
  tone,
  lines,
}: AutomationRunResultPanelProps) {
  if (lines.length === 0) return null;

  const config = TONE_CONFIG[tone];
  const Icon = config.Icon;
  const [primary, ...secondary] = lines;

  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-sm px-3 py-2.5",
        config.container,
      )}
    >
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", config.icon)}
        aria-hidden
      />
      <div className="min-w-0 space-y-1">
        <p className={cn("text-sm font-medium leading-snug", config.primary)}>
          {primary}
        </p>
        {secondary.map((line) => (
          <p
            key={line}
            className={cn("text-xs leading-relaxed", config.secondary)}
          >
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
