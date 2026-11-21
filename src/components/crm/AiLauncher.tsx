import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useServerFn } from "@tanstack/react-start";
import { askAza, type AiMsg, type AiMode, type AiLang } from "@/lib/ai.functions";
import { getSessionToken } from "@/lib/session";
import { Loader2 } from "lucide-react";
import { BarChart3, Boxes, Lightbulb, Maximize2, Minimize2, Send, Wallet, X, EyeOff, ChevronLeft } from "lucide-react";
import { t, useLanguage } from "@/lib/i18n";
import { Compass, Expand, Shrink } from "lucide-react";
import robot from "@/assets/aza-ai-robot.png";
import { cn } from "@/lib/utils";

const KEY = "aza-ai-launcher-hidden";
const MODES: { id: AiMode; icon: typeof BarChart3; label: string }[] = [
  { id: "analytics", icon: BarChart3, label: "Бизнес-талдау" },
  { id: "assistant", icon: Compass, label: "Бизнес-көмекші" },
  { id: "advice", icon: Lightbulb, label: "Бизнес-ұсыныстар" },
];
const SUGGESTIONS: Record<AiMode, { icon: typeof BarChart3; label: string }[]> = {
  analytics: [
    { icon: BarChart3, label: "Осы айдағы жалпы сатылым қанша?" },
    { icon: Wallet, label: "Осы айды өткен аймен салыстыр" },
    { icon: Boxes, label: "Ең көп табыс әкелген тауарлар қандай?" },
  ],
  assistant: [
    { icon: Compass, label: "Жаңа қызметкерді қалай тіркеймін?" },
    { icon: Boxes, label: "Қойма қалдығын қалай көремін?" },
    { icon: Wallet, label: "Кассаны жабу қалай жұмыс істейді?" },
  ],
  advice: [
    { icon: Lightbulb, label: "Айлық сатылымды қалай арттыруға болады?" },
    { icon: Boxes, label: "Қандай тауарларды бірінші сатып алу керек?" },
    { icon: Wallet, label: "Соңғы сатылымдардан қандай мәселелер көрінеді?" },
  ],
};
const AI_LANGS: { id: AiLang; label: string }[] = [{ id: "kk", label: "ҚАЗ" }, { id: "ru", label: "РУС" }, { id: "en", label: "ENG" }];

/** Aza AI: one assistant, three modes (analytics / assistant / advice), shared history. */
export function AiLauncher() {
  const uiLang = useLanguage();
  const [mode, setModeState] = useState<AiMode>("analytics");
  const [lang, setLangState] = useState<AiLang | null>(null);
  const [full, setFull] = useState(false);
  const aiLang: AiLang = lang ?? uiLang;
  useEffect(() => {
    const m = localStorage.getItem("aza-ai-mode"); if (m === "analytics" || m === "assistant" || m === "advice") setModeState(m);
    const l = localStorage.getItem("aza-ai-lang"); if (l === "kk" || l === "ru" || l === "en") setLangState(l);
  }, []);
  const setMode = (m: AiMode) => { setModeState(m); localStorage.setItem("aza-ai-mode", m); };
  const setLang = (l: AiLang) => { setLangState(l); localStorage.setItem("aza-ai-lang", l); };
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
      const r = await ask({ data: { token: getSessionToken() ?? "", messages: next, mode, lang: aiLang } });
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
        "fixed z-40 flex origin-bottom-right flex-col overflow-hidden border border-border bg-card shadow-2xl transition-all duration-300",
        full ? "inset-0 z-50 h-auto w-auto rounded-none" : "bottom-24 right-4 rounded-3xl sm:right-6",
        full ? "" : big ? "h-[min(40rem,calc(100vh-8rem))] w-[min(36rem,calc(100vw-2rem))]" : "h-[min(30rem,calc(100vh-8rem))] w-[min(23rem,calc(100vw-2rem))]",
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
          <div className="hidden items-center rounded-full border border-border p-0.5 sm:flex" role="radiogroup" aria-label={t("Жауап тілі")}>
            {AI_LANGS.map((l) => (
              <button key={l.id} role="radio" aria-checked={aiLang === l.id} onClick={() => setLang(l.id)}
                className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors", aiLang === l.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>{l.label}</button>
            ))}
          </div>
          <IconBtn label={full ? t("Қалыпты көрініс") : t("Толық экран")} onClick={() => setFull(!full)}>
            {full ? <Shrink className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
          </IconBtn>
          {!full && <IconBtn label={big ? t("Кішірейту") : t("Үлкейту")} onClick={() => setBig(!big)}>
            {big ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </IconBtn>}
          <IconBtn label={t("Батырманы жасыру")} onClick={() => hide(true)}><EyeOff className="h-4 w-4" /></IconBtn>
          <IconBtn label={t("Жабу")} onClick={() => { setOpen(false); setFull(false); }}><X className="h-4 w-4" /></IconBtn>
        </div>
        <div className="space-y-2 border-b border-border px-3 py-2">
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1" role="tablist" aria-label={t("Режим")}>
            {MODES.map(({ id, icon: I, label }) => (
              <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)}
                className={cn("flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-semibold transition-all",
                  mode === id ? "bg-card text-foreground shadow-soft ring-1 ring-login-brand" : "text-muted-foreground hover:text-foreground")}>
                <I className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{t(label)}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center rounded-full border border-border p-0.5 sm:hidden">
            {AI_LANGS.map((l) => (
              <button key={l.id} onClick={() => setLang(l.id)}
                className={cn("flex-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", aiLang === l.id ? "bg-foreground text-background" : "text-muted-foreground")}>{l.label}</button>
            ))}
          </div>
        </div>
        <div className={cn("flex-1 overflow-y-auto px-4 py-5", full && "mx-auto w-full max-w-3xl")}>
          <div className="flex items-start gap-3">
            <img src={robot} alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
            <div>
              <p className="font-display text-lg font-bold">{t("Сәлем!")} 👋</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("Мен – Aza AI, сіздің бизнес көмекшіңіз.")}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {SUGGESTIONS[mode].map(({ icon: I, label }) => (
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
        <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className={cn("flex items-center gap-2 border-t border-border p-3", full && "mx-auto w-full max-w-3xl border-x-0")}>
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
