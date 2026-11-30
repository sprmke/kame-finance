'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, Slack } from 'lucide-react';
import { toast } from 'sonner';

import { IntegrationsSettingsSkeleton } from '@/components/shared/skeletons';
import { SettingsCard } from '@/components/shared/SettingsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { api } from '@/lib/api/client';

import { useGoogleLinkCallback } from '@/hooks/use-google-link-callback';

import { GoogleAccountsSettings } from './GoogleAccountsSettings';

export function IntegrationsSettings() {
  useGoogleLinkCallback();
  const utils = api.useUtils();
  const { data: integrations, isLoading } = api.integrations.list.useQuery();
  const { data: googleAccounts, isLoading: isLoadingGoogleAccounts } =
    api.integrations.listGoogleAccounts.useQuery();
  const { data: formConfigs, isLoading: isLoadingConfigs } =
    api.integrations.getFormConfigs.useQuery();
  const upsert = api.integrations.upsert.useMutation({
    onSuccess: () => {
      toast.success('Integration saved — applied on next SOA/reminder run');
      void utils.integrations.list.invalidate();
      void utils.integrations.getFormConfigs.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const [telegramToken, setTelegramToken] = useState('');
  const [telegramChat, setTelegramChat] = useState('');
  const [telegramWebLink, setTelegramWebLink] = useState('');
  const [slackWebhook, setSlackWebhook] = useState('');

  useEffect(() => {
    if (!formConfigs) return;
    if (formConfigs.telegram) {
      setTelegramToken(formConfigs.telegram.botToken ?? '');
      setTelegramChat(formConfigs.telegram.chatId ?? '');
      setTelegramWebLink(formConfigs.telegram.webLink ?? '');
    }
    if (formConfigs.slack) {
      setSlackWebhook(formConfigs.slack.webhookUrl ?? '');
    }
    if (formConfigs.secretsUnavailable.telegram) {
      toast.error(
        'Telegram settings could not be decrypted. Re-enter them and save',
      );
    }
    if (formConfigs.secretsUnavailable.slack) {
      toast.error(
        'Slack webhook could not be decrypted. Re-enter it and save.',
      );
    }
  }, [formConfigs]);

  const connected = new Set(integrations?.map((i) => i.provider) ?? []);
  const gmailConnected =
    connected.has('gmail') && (googleAccounts?.length ?? 0) > 0;

  if (isLoading || isLoadingConfigs || isLoadingGoogleAccounts) {
    return <IntegrationsSettingsSkeleton />;
  }

  return (
    <>
      <GoogleAccountsSettings />

      <SettingsCard
        icon={MessageCircle}
        title="Telegram"
        status={
          connected.has('telegram') ? (
            <StatusBadge label="Connected" variant="success" />
          ) : null
        }
        bodyClassName="grid gap-4 sm:grid-cols-2"
        footer={
          <Button
            className="w-full sm:w-auto"
            loading={upsert.isPending && upsert.variables?.provider === 'telegram'}
            onClick={() =>
              upsert.mutate({
                provider: 'telegram',
                config: {
                  botToken: telegramToken,
                  chatId: telegramChat,
                  webLink: telegramWebLink,
                },
              })
            }
          >
            Save Telegram
          </Button>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="telegram-bot-token">Bot token</Label>
          <PasswordInput
            id="telegram-bot-token"
            value={telegramToken}
            onChange={(e) => setTelegramToken(e.target.value)}
            placeholder="From @BotFather"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="telegram-chat-id">Chat ID</Label>
          <Input
            id="telegram-chat-id"
            value={telegramChat}
            onChange={(e) => setTelegramChat(e.target.value)}
            placeholder="Your chat or group ID"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="telegram-web-link">
            Web link <span className="font-normal text-quiet">optional</span>
          </Label>
          <Input
            id="telegram-web-link"
            value={telegramWebLink}
            onChange={(e) => setTelegramWebLink(e.target.value)}
            placeholder="https://web.telegram.org/k/#@your_bot"
          />
        </div>
      </SettingsCard>

      <SettingsCard
        icon={Slack}
        title="Slack"
        status={
          connected.has('slack') ? (
            <StatusBadge label="Connected" variant="success" />
          ) : null
        }
        footer={
          <Button
            className="w-full sm:w-auto"
            loading={upsert.isPending && upsert.variables?.provider === 'slack'}
            onClick={() =>
              upsert.mutate({
                provider: 'slack',
                config: { webhookUrl: slackWebhook },
              })
            }
          >
            Save Slack
          </Button>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="slack-webhook-url">Webhook URL</Label>
          <PasswordInput
            id="slack-webhook-url"
            value={slackWebhook}
            onChange={(e) => setSlackWebhook(e.target.value)}
            placeholder="https://hooks.slack.com/..."
          />
        </div>
      </SettingsCard>
    </>
  );
}
