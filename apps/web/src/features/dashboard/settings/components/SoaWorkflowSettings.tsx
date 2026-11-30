"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";

import { SettingsCard } from "@/components/shared/SettingsCard";
import { SoaWorkflowSettingsSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api/client";

export function SoaWorkflowSettings() {
  const utils = api.useUtils();
  const { data, isLoading } = api.settings.getWorkflow.useQuery();
  const [day, setDay] = useState("20");

  useEffect(() => {
    if (data?.soaAdvancePromptDay != null) {
      setDay(String(data.soaAdvancePromptDay));
    }
  }, [data?.soaAdvancePromptDay]);

  const save = api.settings.updateSoaAdvancePromptDay.useMutation({
    onSuccess: () => {
      toast.success("Saved");
      void utils.settings.getWorkflow.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const parsed = Number(day);
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 31;

  if (isLoading) {
    return <SoaWorkflowSettingsSkeleton />;
  }

  return (
    <SettingsCard
      icon={CalendarClock}
      title="Early run reminder"
      footer={
        <Button
          type="button"
          className="w-full sm:w-auto"
          disabled={!valid || isLoading}
          loading={save.isPending}
          onClick={() => save.mutate({ day: parsed })}
        >
          Save
        </Button>
      }
    >
      <div className="max-w-[12rem] space-y-1.5">
        <Label htmlFor="soa-advance-prompt-day">Day of month</Label>
        <Input
          id="soa-advance-prompt-day"
          type="number"
          min={1}
          max={31}
          inputMode="numeric"
          className="num"
          disabled={isLoading || save.isPending}
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
      </div>
    </SettingsCard>
  );
}
