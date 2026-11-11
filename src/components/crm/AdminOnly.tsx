import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { useSession, isAdmin } from "@/lib/session";
import { Button } from "@/components/ui/button";

export function AdminOnly({ children }: { children: ReactNode }) {
  const session = useSession();
  if (session === undefined) return null;
  if (!isAdmin(session))
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
        <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-accent text-accent-foreground"><ShieldAlert className="h-5 w-5" /></span>
        <h1 className="text-xl font-extrabold">Бұл бет тек Администраторға қолжетімді</h1>
        <p className="mt-2 text-sm text-muted-foreground">Кіру үшін Администратор ретінде жүйеге кіріңіз.</p>
        <Button asChild className="mt-5 rounded-full"><Link to="/dashboard">Шолуға оралу</Link></Button>
      </div>
    );
  return <>{children}</>;
}

export function Avatar({ name, size = "h-20 w-20 text-3xl" }: { name?: string | null | undefined; size?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-accent font-extrabold text-accent-foreground ${size}`} title="Профиль суреті жүктелмеген">
      {name?.[0] ?? "?"}
    </span>
  );
}

export const monthLabel = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  const names = ["Қаңтар", "Ақпан", "Наурыз", "Сәуір", "Мамыр", "Маусым", "Шілде", "Тамыз", "Қыркүйек", "Қазан", "Қараша", "Желтоқсан"];
  return `${names[(mo ?? 1) - 1]} ${y}`;
};
