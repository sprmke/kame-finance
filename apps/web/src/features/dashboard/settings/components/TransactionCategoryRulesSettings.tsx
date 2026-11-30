"use client";

import { useState } from "react";
import { ArrowRight, Plus, Trash2, Wand } from "lucide-react";
import { toast } from "sonner";

import { SettingsCard } from "@/components/shared/SettingsCard";
import { TransactionCategoryRulesContentSkeleton } from "@/components/shared/skeletons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api/client";

export function TransactionCategoryRulesSettings() {
  const utils = api.useUtils();
  const { data: rules, isLoading } =
    api.transactionCategories.listRules.useQuery();
  const { data: options } = api.transactionCategories.listOptions.useQuery();

  const [keyword, setKeyword] = useState("");
  const [categorySlug, setCategorySlug] = useState("store_shopping");

  const createRule = api.transactionCategories.createRule.useMutation({
    onSuccess: () => {
      setKeyword("");
      void utils.transactionCategories.listRules.invalidate();
      toast.success("Rule added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteRule = api.transactionCategories.deleteRule.useMutation({
    onSuccess: () => {
      void utils.transactionCategories.listRules.invalidate();
      toast.success("Rule removed");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <SettingsCard icon={Wand} title="Category rules" bodyClassName="space-y-4">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!keyword.trim()) return;
            createRule.mutate({ keyword: keyword.trim(), categorySlug });
          }}
        >
          <Input
            placeholder="Keyword (e.g. SHOPEE)"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="sm:flex-1"
          />
          <Select value={categorySlug} onValueChange={setCategorySlug}>
            <SelectTrigger className="sm:w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options
                ?.filter((o) => o.slug !== "unknown")
                .map((opt) => (
                  <SelectItem key={opt.slug} value={opt.slug}>
                    {opt.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <Button
            type="submit"
            variant="outline"
            disabled={!keyword.trim()}
            loading={createRule.isPending}
          >
            <Plus />
            Add
          </Button>
        </form>

        {isLoading ? (
          <TransactionCategoryRulesContentSkeleton />
        ) : !rules?.length ? (
          <p className="rounded-md border border-dashed border-border-strong bg-muted/50 px-3 py-6 text-center text-sm text-muted-foreground">
            No custom rules yet.
          </p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto rounded-md border">
            {rules.map((rule) => (
              <li
                key={rule.id}
                className="flex items-center justify-between gap-3 py-1.5 pl-3 pr-1.5 text-sm"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <code className="rounded-xs bg-muted px-1.5 py-0.5 font-mono text-xs font-medium text-foreground dark:bg-navy-900">
                    {rule.keyword}
                  </code>
                  <ArrowRight className="size-3.5 text-quiet" aria-hidden />
                  <span className="text-foreground">
                    {options?.find((o) => o.slug === rule.categorySlug)
                      ?.label ?? rule.categorySlug}
                  </span>
                  {rule.source === "learned" && (
                    <StatusBadge label="Learned" variant="muted" />
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-8"
                  aria-label="Delete rule"
                  onClick={() => deleteRule.mutate({ ruleId: rule.id })}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
    </SettingsCard>
  );
}
