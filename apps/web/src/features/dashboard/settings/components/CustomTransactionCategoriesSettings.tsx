"use client";

import { useState } from "react";
import { Plus, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { TransactionCategoryRulesContentSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";

export function CustomTransactionCategoriesSettings() {
  const utils = api.useUtils();
  const { data: customCategories, isLoading } =
    api.transactionCategories.listUserCategories.useQuery();
  const [label, setLabel] = useState("");
  const [deleteSlug, setDeleteSlug] = useState<string | null>(null);

  const createCategory = api.transactionCategories.createCategory.useMutation({
    onSuccess: () => {
      setLabel("");
      void utils.transactionCategories.listUserCategories.invalidate();
      void utils.transactionCategories.listOptions.invalidate();
      toast.success("Category added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteCategory = api.transactionCategories.deleteCategory.useMutation({
    onSuccess: () => {
      setDeleteSlug(null);
      void utils.transactionCategories.listUserCategories.invalidate();
      void utils.transactionCategories.listOptions.invalidate();
      void utils.transactionCategories.listRules.invalidate();
      toast.success("Category removed");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <SettingsCard icon={Tags} title="Custom categories" bodyClassName="space-y-4">
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = label.trim();
              if (trimmed.length < 2) return;
              createCategory.mutate({ label: trimmed });
            }}
          >
            <Input
              placeholder="Category name"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={64}
              className="sm:flex-1"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={label.trim().length < 2}
              loading={createCategory.isPending}
            >
              <Plus />
              Add
            </Button>
          </form>

          {isLoading ? (
            <TransactionCategoryRulesContentSkeleton />
          ) : !customCategories?.length ? (
            <p className="rounded-md border border-dashed border-border-strong bg-muted/50 px-3 py-6 text-center text-sm text-muted-foreground">
              No custom categories.
            </p>
          ) : (
            <ul className="divide-y rounded-md border">
              {customCategories.map((category) => (
                <li
                  key={category.id}
                  className="flex items-center justify-between gap-3 py-1.5 pl-3 pr-1.5 text-sm"
                >
                  <span className="font-medium text-foreground">
                    {category.label}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-8"
                    aria-label={`Delete ${category.label}`}
                    onClick={() => setDeleteSlug(category.slug)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
      </SettingsCard>

      <ConfirmDialog
        open={deleteSlug !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteSlug(null);
        }}
        title="Remove category?"
        description="Rules using this category are removed. Existing transaction labels stay as-is."
        confirmLabel="Remove"
        variant="destructive"
        isLoading={deleteCategory.isPending}
        onConfirm={() => {
          if (deleteSlug) deleteCategory.mutate({ slug: deleteSlug });
        }}
      />
    </>
  );
}
