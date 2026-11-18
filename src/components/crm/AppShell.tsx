import { MyPhoto } from "@/components/crm/MyPhoto";
import { t, useLanguage } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Boxes, Menu, X, LogOut } from "lucide-react";
import { isAdmin, setSession, useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { LANGUAGES, selectLanguage } from "@/lib/i18n";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const NAV = [
  { to: "/dashboard", label: "Шолу" },
  { to: "/products", label: "Тауарлар" },
  { to: "/sales", label: "Сатулар" },
  { to: "/orders", label: "Тапсырыстар" },
  { to: "/defects", label: "Ақаулы тауарлар" },
] as const;
const ADMIN_NAV = [
  { to: "/employees", label: "Қызметкерлер" },
  { to: "/expenses", label: "Ай шығындары" },
] as const;

const linkCls = "whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";
const activeCls = "bg-primary text-primary-foreground hover:text-primary-foreground";

export function AppShell({ children }: { children: ReactNode }) {
  const language = useLanguage();
  const [open, setOpen] = useState(false);
  const session = useSession();
  const nav = isAdmin(session) ? [...NAV, ...ADMIN_NAV] : NAV;
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 xl:grid xl:grid-cols-[1fr_auto_1fr]">
          <Link to="/dashboard" className="flex shrink-0 items-center gap-2 font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Boxes className="h-4 w-4" />
            </span>
            <span>Aza <span className="text-muted-foreground">Market</span></span>
          </Link>
          <nav className="hidden items-center gap-1 rounded-full border border-border bg-card p-1 shadow-soft xl:flex">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className={linkCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
                {t(n.label)}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 justify-self-end">
            <Select value={language} onValueChange={(value) => {
              if ((value === "kk" || value === "en" || value === "ru") && session?.token) {
                void selectLanguage(value, session.token, session.seller_id).catch(() => toast.error(t("Тілді сақтау мүмкін болмады. Қайталап көріңіз.")));
              }
            }}>
              <SelectTrigger aria-label={t("Тіл")} className="h-9 w-24 shrink-0 text-xs sm:w-28"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(LANGUAGES).map(([key, label]) => <SelectItem key={key} value={key}>{t(label)}</SelectItem>)}</SelectContent>
            </Select>
            <Link to="/profile" title={t("Менің аккаунтым")} className="shrink-0 rounded-full" activeProps={{ className: "ring-2 ring-primary" }}>
              <MyPhoto name={session?.full_name ?? "S"} className="h-9 w-9 text-sm" />
            </Link>
            <Button variant="outline" size="icon" onClick={() => setSession(null)} title={t("Шығу")} aria-label={t("Шығу")} className="shrink-0 rounded-full">
              <LogOut className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => setOpen(!open)} className="shrink-0 rounded-full xl:hidden" aria-label={t("Мәзір")} aria-expanded={open}>
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        {open && (
          <nav className="grid grid-cols-2 gap-1 border-t border-border/60 px-4 py-3 xl:hidden">
            {[...nav, { to: "/profile", label: t("Менің аккаунтым") } as const].map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className={linkCls + " text-center"} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
                {t(n.label)}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  useLanguage();
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="min-w-0 break-words text-3xl font-extrabold sm:text-4xl">{title}</h1>
      {action}
    </div>
  );
}
