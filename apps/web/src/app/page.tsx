import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  KeyRound,
  Lock,
  Mail,
  UserRound,
} from "lucide-react";

import { BrandRibbon } from "@/components/brand/BrandRibbon";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { FeatureBento } from "@/features/marketing/components/FeatureBento";
import { HeroProductMock } from "@/features/marketing/components/HeroProductMock";
import { MarketingFooter } from "@/features/marketing/components/MarketingFooter";
import { MarketingHeader } from "@/features/marketing/components/MarketingHeader";
import { auth } from "@/lib/auth/auth-config";

const BANKS = [
  "Metrobank",
  "BPI",
  "RCBC",
  "Unionbank",
  "BDO",
  "Security Bank",
  "EastWest",
  "Maya",
] as const;

const STATS = [
  { value: "4", label: "Dedicated bank parsers" },
  { value: "20+", label: "Philippine issuers" },
  { value: "4 days", label: "Reminder window before due" },
  { value: "2", label: "Channels · Telegram and Slack" },
] as const;

const STEPS = [
  { title: "Connect Gmail", body: "Sign in with Google to read statement emails." },
  { title: "Add your cards", body: "Bank, last four digits and PDF password." },
  { title: "Run SOA", body: "Dues are parsed and a summary PDF is generated." },
  { title: "Pay and verify", body: "Get reminders, upload receipts, mark paid." },
] as const;

const SECURITY = [
  { icon: Lock, title: "Encrypted at rest", body: "PDF passwords and integration tokens." },
  { icon: UserRound, title: "Scoped per user", body: "Every query is filtered to your account." },
  { icon: KeyRound, title: "Google OAuth", body: "No passwords stored for sign-in." },
] as const;

function SectionHeading({
  eyebrow,
  lead,
  rest,
  className,
}: {
  eyebrow: string;
  lead: string;
  rest: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-sm font-normal text-primary">{eyebrow}</p>
      <h2 className="mt-3 max-w-3xl text-[32px] font-light leading-[1.1] tracking-[-0.02em] sm:text-heading-lg md:text-[40px]">
        <span className="text-foreground">{lead}</span>{" "}
        <span className="text-muted-foreground">{rest}</span>
      </h2>
    </div>
  );
}

export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect(ROUTES.dashboard.root);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background">
      <section className="relative isolate overflow-hidden">
        <BrandRibbon className="-right-[40%] -top-[150px] -z-10 h-[380px] w-[150%] opacity-60 sm:-top-[18%] sm:opacity-90 sm:-right-[12%] sm:h-[760px] sm:w-[110%] lg:-right-[8%] lg:-top-[30%] lg:h-[880px] lg:w-[78%]" />
        <MarketingHeader />
        <div className="container relative grid gap-16 pb-28 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-10 lg:pb-36 lg:pt-24">
          <div className="max-w-xl">
            <h1 className="text-[44px] font-light leading-[1.03] tracking-[-0.025em] sm:text-display-xl lg:text-display-xxl">
              <span className="text-foreground">
                Every billing cycle, on autopilot.
              </span>{" "}
              <span className="text-muted-foreground">
                Statements, dues and reminders for your Philippine credit
                cards.
              </span>
            </h1>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Button size="xl" asChild className="group rounded-full pr-5">
                <Link href={ROUTES.login}>
                  Start with Google
                  <ArrowRight className="transition-transform duration-240 ease-stripe group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                size="xl"
                variant="secondary"
                asChild
                className="rounded-full bg-white/70 backdrop-blur dark:bg-transparent"
              >
                <Link href={ROUTES.login}>Sign in</Link>
              </Button>
            </div>
          </div>
          <HeroProductMock className="mx-auto w-full max-w-[560px] lg:mr-0" />
        </div>
      </section>

      <section className="border-y bg-background">
        <div className="container">
          <div className="frame-x flex flex-col items-center gap-6 px-6 py-10 md:flex-row md:justify-between">
            <p className="shrink-0 text-sm text-muted-foreground">
              Built for Philippine banks
            </p>
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 md:justify-end">
              {BANKS.map((bank) => (
                <li
                  key={bank}
                  className="text-lg font-medium tracking-[-0.02em] text-quiet"
                >
                  {bank}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="product" className="scroll-mt-8 bg-muted">
        <div className="container">
          <div className="frame-x px-0 py-20 sm:px-6 lg:py-28">
            <SectionHeading
              eyebrow="Product"
              lead="One place for every card."
              rest="From the statement email to the payment receipt, each step is tracked and automated."
              className="px-4 sm:px-0"
            />
            <div className="mt-12">
              <FeatureBento />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y bg-background">
        <div className="container">
          <dl className="frame-x grid grid-cols-2 lg:grid-cols-4">
            {STATS.map((stat, index) => (
              <div
                key={stat.label}
                className={
                  "border-b px-6 py-10 lg:border-b-0 " +
                  (index % 2 === 0 ? "border-r " : "") +
                  (index === 1 ? "lg:border-r" : "")
                }
              >
                <dt className="sr-only">{stat.label}</dt>
                <dd className="num text-[40px] font-light leading-none tracking-[-0.03em] text-foreground lg:text-[48px]">
                  {stat.value}
                </dd>
                <dd className="mt-3 text-sm text-muted-foreground">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 bg-background">
        <div className="container">
          <div className="frame-x px-4 py-20 sm:px-6 lg:py-28">
            <SectionHeading
              eyebrow="How it works"
              lead="Set up once."
              rest="Every month after that runs by itself."
            />
            <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              <span
                className="hairline-dashed absolute left-0 right-0 top-4 hidden h-px lg:block"
                aria-hidden
              />
              {STEPS.map((step, index) => (
                <li key={step.title} className="relative">
                  <span className="relative flex size-8 items-center justify-center rounded-full border bg-card text-sm text-primary shadow-xs">
                    {index + 1}
                  </span>
                  <h3 className="mt-5 text-title text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm font-light text-soft">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section
        id="security"
        className="relative isolate scroll-mt-8 overflow-hidden bg-navy-990 text-white"
      >
        <div
          className="absolute -right-40 top-0 -z-10 h-[420px] w-[720px] rounded-full bg-[radial-gradient(closest-side,rgba(83,58,253,0.55),transparent)] blur-2xl"
          aria-hidden
        />
        <div
          className="absolute -left-20 bottom-0 -z-10 h-[300px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(244,75,204,0.28),transparent)] blur-2xl"
          aria-hidden
        />
        <div className="container">
          <div className="border-x border-white/10 px-4 py-20 sm:px-6 lg:py-28">
            <p className="text-sm text-[#92adff]">Security</p>
            <h2 className="mt-3 max-w-3xl text-[32px] font-light leading-[1.1] tracking-[-0.02em] md:text-[40px]">
              <span className="text-white">Your secrets stay yours.</span>{" "}
              <span className="text-navy-300">
                Built on Supabase with encrypted credentials and user-scoped
                data.
              </span>
            </h2>
            <div className="mt-14 grid gap-px overflow-hidden rounded-md border border-white/10 bg-white/10 md:grid-cols-3">
              {SECURITY.map((item) => (
                <div key={item.title} className="bg-navy-975/90 p-6 sm:p-8">
                  <item.icon className="size-5 text-[#92adff]" />
                  <h3 className="mt-5 text-title text-white">{item.title}</h3>
                  <p className="mt-1.5 text-sm font-light text-navy-300">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-background">
        <BrandRibbon className="-bottom-[40%] -right-[30%] -z-10 h-[520px] w-[90%] opacity-60" />
        <div className="container">
          <div className="frame-x flex flex-col items-start gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:py-28">
            <h2 className="max-w-2xl text-[32px] font-light leading-[1.1] tracking-[-0.02em] md:text-[40px]">
              <span className="text-foreground">Ready for your next cycle?</span>{" "}
              <span className="text-muted-foreground">
                Connect Gmail, add your cards and run your first SOA in
                minutes.
              </span>
            </h2>
            <div className="flex flex-wrap gap-3">
              <Button size="xl" asChild className="group rounded-full pr-5">
                <Link href={ROUTES.login}>
                  <Mail />
                  Continue with Google
                  <ArrowRight className="transition-transform duration-240 ease-stripe group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
