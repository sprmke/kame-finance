import { redirect } from "next/navigation";

import { DashboardSidebar } from "@/features/dashboard/components/DashboardSidebar";
import { DashboardTopBar } from "@/features/dashboard/components/DashboardTopBar";
import { MobileDashboardNav } from "@/features/dashboard/components/MobileDashboardNav";
import { SoaAdvanceRunPrompt } from "@/features/dashboard/soa/components/SoaAdvanceRunPrompt";
import { ROUTES } from "@/config/routes";
import { auth } from "@/lib/auth/auth-config";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect(ROUTES.login);

  return (
    <div className="relative flex min-h-screen flex-col bg-background md:flex-row">
      <DashboardSidebar user={session.user} />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <MobileDashboardNav user={session.user} />
        <DashboardTopBar user={session.user} />
        <main className="min-w-0 flex-1 overflow-x-hidden">
          <div className="mx-auto w-full max-w-page px-4 pb-16 pt-6 sm:px-6 md:pt-8 lg:px-8">
            {children}
          </div>
        </main>
      </div>
      <SoaAdvanceRunPrompt />
    </div>
  );
}
