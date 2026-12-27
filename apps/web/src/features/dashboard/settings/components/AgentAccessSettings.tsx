"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Bot, Check, Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { AgentTokensContentSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AGENT_TOKEN_DEFAULT_DAYS,
  parseScopes,
  type AgentAccessLevel,
} from "@/lib/agent-access/access";
import { api } from "@/lib/api/client";

const ACCESS_LABELS: Record<AgentAccessLevel, string> = {
  read: "Read only",
  read_write: "Read and write",
};

const EXPIRY_DAYS = [30, 90, AGENT_TOKEN_DEFAULT_DAYS, 365];

/** The shared option shrinks at 768px; these keep a full touch target on tablets. */
const OPTION_CLASS = "md:min-h-11 lg:min-h-0";

type TokenToRevoke = { id: string; name: string };

export function AgentAccessSettings() {
  const utils = api.useUtils();
  const {
    data: tokens,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = api.agentTokens.list.useQuery();
  const [createOpen, setCreateOpen] = useState(false);
  const [toRevoke, setToRevoke] = useState<TokenToRevoke | null>(null);

  const revoke = api.agentTokens.revoke.useMutation({
    onSuccess: () => {
      setToRevoke(null);
      void utils.agentTokens.list.invalidate();
      toast.success("Token revoked");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <SettingsCard
        icon={Bot}
        title="Access tokens"
        bodyClassName="space-y-4"
        footer={
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto lg:min-h-0"
            disabled={!tokens}
            onClick={() => setCreateOpen(true)}
          >
            <Plus />
            New token
          </Button>
        }
      >
        {isLoading ? (
          <AgentTokensContentSkeleton />
        ) : isError && !tokens ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"
          >
            <p>Could not load your tokens.</p>
            <Button
              variant="outline"
              className="min-h-11 lg:min-h-0"
              loading={isFetching}
              onClick={() => void refetch()}
            >
              Try again
            </Button>
          </div>
        ) : !tokens?.length ? (
          <p className="rounded-md border border-dashed border-border-strong bg-muted/50 px-3 py-6 text-center text-sm text-muted-foreground">
            No tokens yet.
          </p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto rounded-md border">
            {tokens.map((token) => {
              const canWrite = parseScopes(token.scopes).includes("write");
              const expired = token.expiresAt <= new Date();
              return (
                <li
                  key={token.id}
                  className="flex items-center justify-between gap-3 py-2 pl-3 pr-1.5 text-sm"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="min-w-0 truncate font-medium text-foreground">
                        {token.name}
                      </span>
                      <StatusBadge
                        label={ACCESS_LABELS[canWrite ? "read_write" : "read"]}
                        variant="muted"
                      />
                      {expired ? (
                        <StatusBadge label="Expired" variant="warning" />
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <code className="font-mono">{token.tokenPrefix}…</code>
                      {" · "}
                      {token.lastUsedAt
                        ? `Used ${formatDistanceToNow(token.lastUsedAt, { addSuffix: true })}`
                        : "Never used"}
                      {" · "}
                      {expired ? "Expired" : "Expires"}{" "}
                      {token.expiresAt.toLocaleDateString("en-PH", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "Asia/Manila",
                      })}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive lg:size-8"
                    aria-label={`Revoke ${token.name}`}
                    onClick={() =>
                      setToRevoke({ id: token.id, name: token.name })
                    }
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </SettingsCard>

      <CreateTokenDialog open={createOpen} onOpenChange={setCreateOpen} />

      <ConfirmDialog
        open={toRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setToRevoke(null);
        }}
        title="Revoke token?"
        description={`"${toRevoke?.name ?? ""}" stops working right away. This cannot be undone.`}
        confirmLabel="Revoke"
        variant="destructive"
        isLoading={revoke.isPending}
        onConfirm={() => {
          if (toRevoke) revoke.mutate({ id: toRevoke.id });
        }}
      />
    </>
  );
}

function CreateTokenDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const utils = api.useUtils();
  const [name, setName] = useState("");
  const [access, setAccess] = useState<AgentAccessLevel>("read");
  const [days, setDays] = useState(String(AGENT_TOKEN_DEFAULT_DAYS));
  const [copied, setCopied] = useState(false);

  const create = api.agentTokens.create.useMutation({
    onSuccess: () => void utils.agentTokens.list.invalidate(),
    onError: (e) => toast.error(e.message),
  });
  const token = create.data?.token;

  function close() {
    onOpenChange(false);
    create.reset();
    setName("");
    setAccess("read");
    setDays(String(AGENT_TOKEN_DEFAULT_DAYS));
    setCopied(false);
  }

  async function copyToken(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error("Could not copy. Select the token and copy it.");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !create.isPending) close();
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!create.isPending}
        onInteractOutside={(e) => {
          if (token) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (token) e.preventDefault();
        }}
      >
        {token ? (
          <>
            <DialogHeader>
              <DialogTitle>Token created</DialogTitle>
              <DialogDescription>
                Copy it now. You will not see it again. Keep it private, like a
                password: anyone who has it can use this access.
              </DialogDescription>
            </DialogHeader>
            <textarea
              readOnly
              rows={2}
              aria-label="Token"
              value={token}
              onFocus={(e) => e.target.select()}
              className="resize-none break-all rounded-md border bg-muted/50 px-3 py-2.5 font-mono text-xs text-foreground focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]"
            />
            <DialogFooter>
              <Button
                variant="outline"
                className="min-h-11 lg:min-h-0"
                onClick={close}
              >
                Done
              </Button>
              <Button
                className="min-h-11 lg:min-h-0"
                onClick={() => void copyToken(token)}
              >
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form
            className="contents"
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate({
                name: name.trim(),
                access,
                expiresInDays: Number(days),
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>New token</DialogTitle>
              <DialogDescription>
                Never shows full card numbers or passwords. Read and write can
                also mark dues paid or unpaid, set categories and add
                statements.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="agent-token-name">Name</Label>
                <Input
                  id="agent-token-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My assistant"
                  maxLength={64}
                  autoComplete="off"
                  disabled={create.isPending}
                  className="h-11 lg:h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agent-token-access">Access</Label>
                <Select
                  value={access}
                  disabled={create.isPending}
                  onValueChange={(value) =>
                    setAccess(value === "read_write" ? "read_write" : "read")
                  }
                >
                  <SelectTrigger
                    id="agent-token-access"
                    className="h-11 lg:h-9"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="read" className={OPTION_CLASS}>
                      {ACCESS_LABELS.read}
                    </SelectItem>
                    <SelectItem value="read_write" className={OPTION_CLASS}>
                      {ACCESS_LABELS.read_write}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agent-token-expiry">Expires in</Label>
                <Select
                  value={days}
                  disabled={create.isPending}
                  onValueChange={setDays}
                >
                  <SelectTrigger
                    id="agent-token-expiry"
                    className="h-11 lg:h-9"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPIRY_DAYS.map((d) => (
                      <SelectItem
                        key={d}
                        value={String(d)}
                        className={OPTION_CLASS}
                      >
                        {d} days
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 lg:min-h-0"
                disabled={create.isPending}
                onClick={close}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="min-h-11 lg:min-h-0"
                disabled={!name.trim()}
                loading={create.isPending}
              >
                Create token
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
