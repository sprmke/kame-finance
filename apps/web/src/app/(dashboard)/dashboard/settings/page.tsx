import { DashboardPageHeader } from "@/components/shared/DashboardPageHeader";
import { TrpcHydrate } from "@/components/providers/TrpcHydrate";
import { SettingsSection } from "@/components/shared/SettingsCard";
import { AgentAccessSettings } from "@/features/dashboard/settings/components/AgentAccessSettings";
import { AiApiKeysSettings } from "@/features/dashboard/settings/components/AiApiKeysSettings";
import { IntegrationsSettings } from "@/features/dashboard/settings/components/IntegrationsSettings";
import { SoaWorkflowSettings } from "@/features/dashboard/settings/components/SoaWorkflowSettings";
import { CustomTransactionCategoriesSettings } from "@/features/dashboard/settings/components/CustomTransactionCategoriesSettings";
import { TransactionCategoryRulesSettings } from "@/features/dashboard/settings/components/TransactionCategoryRulesSettings";
import { prefetchForPage } from "@/server/ssr";

export default async function SettingsPage() {
  const state = await prefetchForPage((helpers) =>
    Promise.all([
      helpers.integrations.list.prefetch(),
      helpers.integrations.listGoogleAccounts.prefetch(),
      helpers.integrations.getFormConfigs.prefetch(),
      helpers.creditCards.list.prefetch(),
      helpers.settings.getWorkflow.prefetch(),
      helpers.agentTokens.list.prefetch(),
    ]),
  );

  return (
    <TrpcHydrate state={state}>
      <div className="space-y-8">
        <DashboardPageHeader title="Settings" />

        <SettingsSection title="Integrations">
          <IntegrationsSettings />
        </SettingsSection>

        <SettingsSection title="AI">
          <AiApiKeysSettings />
        </SettingsSection>

        <SettingsSection title="SOA">
          <SoaWorkflowSettings />
        </SettingsSection>

        <SettingsSection title="Categories">
          <CustomTransactionCategoriesSettings />
          <TransactionCategoryRulesSettings />
        </SettingsSection>

        <SettingsSection title="Agent access">
          <AgentAccessSettings />
        </SettingsSection>
      </div>
    </TrpcHydrate>
  );
}
