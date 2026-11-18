import { t, useLanguage } from "@/lib/i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppShell } from "@/components/crm/AppShell";
import { Toaster } from "@/components/ui/sonner";
import { LoginScreen } from "@/components/crm/LoginScreen";
import { useSession } from "@/lib/session";
import { PwaControls } from "@/components/crm/PwaControls";
import { startSync } from "@/lib/crm-store";
import { LanguageProvider } from "@/lib/i18n";

function NotFoundComponent() {
  useLanguage();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("Бет табылмады")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t(" Сіз іздеген бет жоқ немесе басқа жерге ауыстырылған. ")}</p>
        <div className="mt-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >{t(" Шолуға оралу ")}</Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  useLanguage();
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{t(" Бет жүктелмеді ")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t(" Бізде қате орын алды. Бетті жаңартып көріңіз немесе шолуға оралыңыз. ")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >{t(" Қайталау ")}</button>
          <a
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >{t(" Шолуға оралу ")}</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Aza Market" },
      { name: "description", content: t("Сатулар, тауарлар және қойма үшін жеңіл CRM және ERP.") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#161b15" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Aza Market" },
          ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Noto+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  useLanguage();
  return (
    <html lang="kk">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  useLanguage();
  const { queryClient } = Route.useRouteContext();
  const session = useSession();
  const token = session?.token;
  useEffect(() => (token ? startSync() : undefined), [token]);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
      <PwaControls />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      {session === undefined ? (
        <div className="min-h-screen bg-banner" />
      ) : session ? (
        <AppShell>
          <Outlet />
        </AppShell>
      ) : (
        <LoginScreen />
      )}
      <Toaster richColors position="top-center" />
      </LanguageProvider>
    </QueryClientProvider>
  );
}
