import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useServerFn } from "@tanstack/react-start";
import { askAza, type AiMsg } from "@/lib/ai.functions";
import { getSessionToken } from "@/lib/session";
import { Loader2 } from "lucide-react";
import { BarChart3, Boxes, Lightbulb, Maximize2, Minimize2, Send, Wallet, X, EyeOff, ChevronLeft } from "lucide-react";
import { t, useLanguage } from "@/lib/i18n";
import robot from "@/assets/aza-ai-robot.png";
import { cn } from "@/lib/utils";

const KEY = "aza-ai-launcher-hidden";
const SUGGESTIONS = [
  { icon: BarChart3, label: "Сатылымды талдау" },
  { icon: Boxes, label: "Қойма жағдайы" },
  { icon: Wallet, label: "Қаржы есебі" },
  { icon: Lightbulb, label: "Ұсыныстар" },
];

/** Visual-only assistant launcher. No AI integration yet. */
export function AiLauncher() {
  useLanguage();
  const [open, setOpen] = useState(false);
  const [big, setBig] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<AiMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const ask = useServerFn(askAza);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);
  const send = async (q: string) => {
    const v = q.trim(); if (!v || busy) return;
    const next = [...msgs, { role: "user" as const, content: v }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      const r = await ask({ data: { token: getSessionToken() ?? "", messages: next } });
      setMsgs([...next, { role: "assistant", content: r.text }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: "⚠️ " + (e instanceof Error ? e.message : t("Қате орын алды")) }]);
    } finally { setBusy(false); }
  };
  useEffect(() => { setHidden(localStorage.getItem(KEY) === "1"); }, []);
  const hide = (v: boolean) => { setHidden(v); setOpen(false); localStorage.setItem(KEY, v ? "1" : "0"); };

  if (hidden) {
    return (
      <button onClick={() => hide(false)} aria-label={t("Aza AI көмекшісін көрсету")} title={t("Aza AI көмекшісін көрсету")}
        className="fixed bottom-6 right-0 z-40 flex items-center gap-1 rounded-l-full border border-r-0 border-border bg-card py-1.5 pl-1.5 pr-2 shadow-soft transition-all hover:pl-3">
        <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground" />
        <img src={robot} alt="" width={24} height={24} className="h-6 w-6" />
      </button>
    );
  }

  return (
    <>
      <div className={cn(
        "fixed bottom-24 right-4 z-40 flex origin-bottom-right flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl transition-all duration-300 sm:right-6",
        big ? "h-[min(40rem,calc(100vh-8rem))] w-[min(36rem,calc(100vw-2rem))]" : "h-[min(30rem,calc(100vh-8rem))] w-[min(23rem,calc(100vw-2rem))]",
        open ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0",
      )} role="dialog" aria-label="Aza AI" aria-hidden={!open}>
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <img src={robot} alt="" width={36} height={36} className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold leading-tight">Aza AI</p>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />{t("Онлайн")}
            </span>
          </div>
          <IconBtn label={big ? t("Кішірейту") : t("Үлкейту")} onClick={() => setBig(!big)}>
            {big ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label={t("Батырманы жасыру")} onClick={() => hide(true)}><EyeOff className="h-4 w-4" /></IconBtn>
          <IconBtn label={t("Жабу")} onClick={() => setOpen(false)}><X className="h-4 w-4" /></IconBtn>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-5">
          <div className="flex items-start gap-3">
            <img src={robot} alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
            <div>
              <p className="font-display text-lg font-bold">{t("Сәлем!")} 👋</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("Мен – Aza AI, сіздің бизнес көмекшіңіз.")}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {SUGGESTIONS.map(({ icon: I, label }) => (
              <button key={label} onClick={() => send(t(label))}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-sm font-medium transition-colors hover:border-login-brand hover:bg-login-brand/15">
                <I className="h-4 w-4" />{t(label)}
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-3">
            {msgs.map((m, i) => m.role === "user"
              ? <div key={i} className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-login-brand px-3.5 py-2 text-sm text-login-brand-foreground">{m.content}</div>
              : <div key={i} className="prose prose-sm max-w-none text-sm text-foreground [&_p]:my-1.5 [&_table]:text-xs"><ReactMarkdown>{m.content}</ReactMarkdown></div>)}
            {busy && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t("Aza AI ойланып жатыр...")}</div>}
            <div ref={endRef} />
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="flex items-center gap-2 border-t border-border p-3">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Сұрағыңызды жазыңыз...")}
            className="h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm outline-none focus:border-login-brand" />
          <button type="submit" disabled={busy || !text.trim()} aria-label={t("Жіберу")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-login-brand text-login-brand-foreground transition-transform hover:scale-105 disabled:opacity-50">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      <button onClick={() => setOpen(!open)} aria-label="Aza AI" aria-expanded={open}
        className="fixed bottom-6 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-login-brand shadow-lg ring-4 ring-background transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:right-6">
        {open ? <X className="h-5 w-5 text-login-brand-foreground" /> : <img src={robot} alt="" width={44} height={44} className="h-11 w-11" />}
      </button>
    </>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label}
      className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
      {children}
    </button>
  );
}
