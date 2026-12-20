"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

import { AiKeysCardSkeleton } from "@/components/shared/skeletons";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import {
  AI_KEY_PROVIDERS,
  AI_PROVIDER_LABELS,
  type AiKeyProvider,
} from "@/lib/ai/types";
import { api } from "@/lib/api/client";

function ProviderKeysField({
  provider,
  label,
  model,
  savedKeyCount,
  value,
  onChange,
  onSave,
  onTest,
  saving,
  testing,
  busy,
  canTest,
}: {
  provider: AiKeyProvider;
  label: string;
  model: string;
  savedKeyCount: number;
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onTest: () => void;
  saving: boolean;
  testing: boolean;
  busy: boolean;
  canTest: boolean;
}) {
  const hasDraft = value.trim().length > 0;
  const testEnabled = canTest && !hasDraft;
  const placeholder =
    savedKeyCount > 0
      ? `${savedKeyCount} key${savedKeyCount > 1 ? "s" : ""} saved — paste to replace`
      : "key1, key2, …";

  return (
    <div className="flex flex-col gap-3 rounded-md border p-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Label htmlFor={`${provider}-keys`} className="text-foreground">
          {label}
        </Label>
        {savedKeyCount > 0 && !hasDraft ? (
          <StatusBadge label={`${savedKeyCount} saved`} variant="success" />
        ) : null}
        <span className="ml-auto min-w-0 truncate font-mono text-xs text-muted-foreground">
          {model}
        </span>
      </div>
      <PasswordInput
        id={`${provider}-keys`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="min-h-11 lg:min-h-0"
      />
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          className="min-h-11 flex-1 sm:flex-none lg:min-h-0"
          disabled={busy || !hasDraft}
          onClick={onSave}
        >
          {saving ? "Saving…" : `Save ${label}`}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 flex-1 sm:flex-none lg:min-h-0"
          disabled={busy || !testEnabled}
          onClick={onTest}
        >
          {testing ? "Testing…" : "Test"}
        </Button>
      </div>
    </div>
  );
}

export function AiApiKeysSettings() {
  const utils = api.useUtils();
  const { data: formConfig, isLoading } = api.aiKeys.getFormConfig.useQuery();

  const [inputs, setInputs] = useState<Record<AiKeyProvider, string>>({
    anthropic: "",
    openai: "",
    gemini: "",
    groq: "",
  });

  useEffect(() => {
    if (!formConfig?.secretsUnavailable) return;
    toast.error(
      "Some API keys could not be decrypted. Re-enter them and save.",
    );
  }, [formConfig?.secretsUnavailable]);

  const save = api.aiKeys.save.useMutation({
    onSuccess: (result, { provider }) => {
      const label = AI_PROVIDER_LABELS[provider];
      setInputs((prev) => ({ ...prev, [provider]: "" }));
      toast.success(
        result.keyCount > 0
          ? `${result.keyCount} ${label} key${result.keyCount > 1 ? "s" : ""} saved`
          : `${label} keys cleared`,
      );
      void utils.aiKeys.getFormConfig.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const verify = api.aiKeys.verify.useMutation({
    onSuccess: ({ provider, results }) => {
      const label = AI_PROVIDER_LABELS[provider];
      if (results.length === 0) {
        toast.error(`No ${label} keys to test`);
        return;
      }
      const ok = results.filter((r) => r.ok).length;
      if (ok === results.length) {
        toast.success(
          `All ${results.length} ${label} key${results.length > 1 ? "s" : ""} connected`,
        );
        return;
      }
      toast.error(`${ok}/${results.length} ${label} keys connected`);
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return <AiKeysCardSkeleton />;
  }

  return (
    <SettingsCard
      icon={Sparkles}
      title="Receipt AI"
      bodyClassName="grid grid-cols-1 gap-4 xl:grid-cols-2"
    >
      {AI_KEY_PROVIDERS.map((provider) => {
        const savedKeyCount = formConfig?.providers[provider].keyCount ?? 0;
        return (
          <ProviderKeysField
            key={provider}
            provider={provider}
            label={AI_PROVIDER_LABELS[provider]}
            model={formConfig?.providers[provider].model ?? ""}
            savedKeyCount={savedKeyCount}
            value={inputs[provider]}
            onChange={(value) =>
              setInputs((prev) => ({ ...prev, [provider]: value }))
            }
            saving={save.isPending && save.variables?.provider === provider}
            testing={
              verify.isPending && verify.variables?.provider === provider
            }
            busy={save.isPending || verify.isPending}
            canTest={savedKeyCount > 0}
            onSave={() => save.mutate({ provider, keys: inputs[provider] })}
            onTest={() => verify.mutate({ provider, keys: undefined })}
          />
        );
      })}
      <p className="text-xs text-muted-foreground xl:col-span-2">
        Test checks that the key works. It does not read a receipt.
      </p>
    </SettingsCard>
  );
}
