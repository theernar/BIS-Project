import { t, useLanguage } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { initializePwa } from "@/lib/pwa";

export function PwaControls() {
  useLanguage();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    void initializePwa().catch(() => undefined);
    const connection = () => { setOffline(!navigator.onLine); };
    connection();
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    return () => {
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
    };
  }, []);
  if (!offline) return null;
  return <div role="status" className="border-b border-border bg-warning px-4 py-3 text-center text-sm text-warning-foreground"><WifiOff className="mr-2 inline h-4 w-4" />{t("Сіз желіден тыссыз. Сақталған беттер қолжетімді; кіру немесе сатуды өзгерту үшін қайта қосылыңыз.")}</div>;
}
