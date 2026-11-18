import { Languages } from "lucide-react";
import { toast } from "sonner";
import { LANGUAGES, selectLanguage, t, useLanguage } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function LanguageSettings() {
  const language = useLanguage();
  const session = useSession();
  return (
    <section className="mb-6 flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-muted"><Languages className="h-5 w-5" /></span>
        <div><h2 className="font-semibold">{t("Интерфейс тілі")}</h2><p className="text-sm text-muted-foreground">{t("Таңдалған тіл аккаунтыңызда сақталады.")}</p></div>
      </div>
      <Select value={language} onValueChange={(value) => {
        if ((value === "kk" || value === "en" || value === "ru") && session?.token) {
          void selectLanguage(value, session.token, session.seller_id).catch(() => toast.error(t("Тілді сақтау мүмкін болмады. Қайталап көріңіз.")));
        }
      }}>
        <SelectTrigger aria-label={t("Тіл")} className="w-full sm:w-48"><SelectValue /></SelectTrigger>
        <SelectContent>{Object.entries(LANGUAGES).map(([key, label]) => <SelectItem key={key} value={key}>{t(label)}</SelectItem>)}</SelectContent>
      </Select>
    </section>
  );
}
