import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useServerFn } from "@tanstack/react-start";
import { askAza, type AiMsg, type AiMode, type AiLang } from "@/lib/ai.functions";
import { getSessionToken } from "@/lib/session";
import {
  BarChart3, Boxes, Lightbulb, Maximize2, Minimize2, Send, Wallet, X, EyeOff, ChevronLeft,
  Compass, Expand, Shrink, Loader2, Languages, RotateCcw,
} from "lucide-react";
import { tIn, useLanguage } from "@/lib/i18n";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import robot from "@/assets/aza-ai-robot.png";
import { cn } from "@/lib/utils";

const KEY = "aza-ai-launcher-hidden";
const MODES: { id: AiMode; icon: typeof BarChart3; label: string; desc: string }[] = [
  { id: "analytics", icon: BarChart3, label: "Бизнес-талдау", desc: "Нақты дерекқор негізіндегі сандар мен есептер" },
  { id: "assistant", icon: Compass, label: "Бизнес-көмекші", desc: "Жүйені пайдалану бойынша қадамдық нұсқаулар" },
  { id: "advice", icon: Lightbulb, label: "Бизнес-ұсыныстар", desc: "Деректерге сүйенген кеңестер мен идеялар" },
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

/** Aza AI: one assistant, three modes (analytics / assistant / advice), shared history. Its UI follows the chat's own language switch. */
export function AiLauncher() {
  const uiLang = useLanguage();
  const [mode, setModeState] = useState<AiMode>("analytics");
  const [lang, setLangState] = useState<AiLang | null>(null);
  const [full, setFull] = useState(false);
  const aiLang: AiLang = lang ?? uiLang;
  const tr = (s: string) => tIn(s, aiLang);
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
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = scrollRef.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }, [msgs, busy, open, full]);
  const send = async (q: string) => {
    const v = q.trim(); if (!v || busy) return;
    const next = [...msgs, { role: "user" as const, content: v }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      const r = await ask({ data: { token: getSessionToken() ?? "", messages: next, mode, lang: aiLang } });
      setMsgs([...next, { role: "assistant", content: r.text }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: "⚠️ " + (e instanceof Error ? e.message : tr("Қате орын алды")) }]);
    } finally { setBusy(false); }
  };
  useEffect(() => { setHidden(localStorage.getItem(KEY) === "1"); }, []);
  const hide = (v: boolean) => { setHidden(v); setOpen(false); setFull(false); localStorage.setItem(KEY, v ? "1" : "0"); };
  const cur = MODES.find((m) => m.id === mode) ?? MODES[0]!;

  if (hidden) {
    return (
      <button onClick={() => hide(false)} aria-label={tr("Aza AI көмекшісін көрсету")} title={tr("Aza AI көмекшісін көрсету")}
        className="fixed bottom-6 right-0 z-40 flex items-center gap-1 rounded-l-full border border-r-0 border-border bg-card py-1.5 pl-1.5 pr-2 shadow-soft transition-all hover:pl-3">
        <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground" />
        <img src={robot} alt="" width={24} height={24} className="h-6 w-6" />
      </button>
    );
  }

  const wrap = full ? "mx-auto w-full max-w-5xl" : "";

  return (
    <>
      <div className={cn(
        "fixed flex flex-col overflow-hidden border-border bg-card transition-all duration-300",
        // Full screen sits below the sticky site header (z-30) so main navigation stays usable.
        full ? "inset-x-0 bottom-0 top-16 z-20 border-t" : "bottom-24 right-4 z-40 origin-bottom-right rounded-3xl border shadow-2xl sm:right-6",
        full ? "" : big ? "h-[min(42rem,calc(100dvh-8rem))] w-[min(40rem,calc(100vw-2rem))]" : "h-[min(34rem,calc(100dvh-8rem))] w-[min(26rem,calc(100vw-2rem))]",
        open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0",
      )} role="dialog" aria-label="Aza AI" aria-hidden={!open}>
        {/* Header */}
        <div className="border-b border-border bg-background/60 backdrop-blur">
          <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3", wrap)}>
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <img src={robot} alt="" width={36} height={36} className="h-9 w-9 shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-base font-bold leading-tight">Aza AI</p>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />{tr("Онлайн")}
                </span>
              </div>
            </div>
            <div className="order-last flex w-full items-center gap-2 sm:order-none sm:w-auto">
              <Select value={mode} onValueChange={(v) => setMode(v as AiMode)}>
                <SelectTrigger aria-label={tr("Режим")} className="h-9 min-w-0 flex-1 gap-2 rounded-full text-xs font-semibold sm:w-48 sm:flex-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end" className="z-[60]">
                  {MODES.map(({ id, icon: I, label, desc }) => (
                    <SelectItem key={id} value={id} className="py-2">
                      <span className="flex items-center gap-2"><I className="h-4 w-4 shrink-0" />{tr(label)}</span>
                      <span className="sr-only"> — {tr(desc)}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={aiLang} onValueChange={(v) => setLang(v as AiLang)}>
                <SelectTrigger aria-label={tr("Жауап тілі")} className="h-9 w-[5.5rem] shrink-0 gap-1.5 rounded-full text-xs font-semibold">
                  <Languages className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /><SelectValue />
                </SelectTrigger>
                <SelectContent align="end" className="z-[60]">
                  {AI_LANGS.map((l) => <SelectItem key={l.id} value={l.id} className="text-xs font-semibold">{l.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center">
              {msgs.length > 0 && <IconBtn label={tr("Жаңа чат")} onClick={() => setMsgs([])}><RotateCcw className="h-4 w-4" /></IconBtn>}
              <IconBtn label={full ? tr("Қалыпты көрініс") : tr("Толық экран")} onClick={() => setFull(!full)}>
                {full ? <Shrink className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
              </IconBtn>
              {!full && <IconBtn label={big ? tr("Кішірейту") : tr("Үлкейту")} onClick={() => setBig(!big)}>
                {big ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </IconBtn>}
              <IconBtn label={tr("Батырманы жасыру")} onClick={() => hide(true)}><EyeOff className="h-4 w-4" /></IconBtn>
              <IconBtn label={tr("Жабу")} onClick={() => { setOpen(false); setFull(false); }}><X className="h-4 w-4" /></IconBtn>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-muted/30">
          <div className={cn("flex flex-col gap-4 px-4 py-5 sm:px-6", wrap)}>
            {msgs.length === 0 && (
              <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <img src={robot} alt="" width={44} height={44} className="h-11 w-11 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold">{tr("Сәлем!")} 👋</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{tr("Мен – Aza AI, сіздің бизнес көмекшіңіз.")}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                  <cur.icon className="h-4 w-4 shrink-0 text-foreground" />
                  <span><span className="font-semibold text-foreground">{tr(cur.label)}</span> · {tr(cur.desc)}</span>
                </div>
                <div className={cn("mt-4 grid gap-2", full ? "sm:grid-cols-3" : "grid-cols-1")}>
                  {SUGGESTIONS[mode].map(({ icon: I, label }) => (
                    <button key={label} onClick={() => send(tr(label))}
                      className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-3 py-2.5 text-left text-sm font-medium transition-colors hover:border-login-brand hover:bg-login-brand/15">
                      <I className="h-4 w-4 shrink-0 text-muted-foreground" /><span>{tr(label)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => m.role === "user"
              ? <div key={i} className="max-w-[85%] self-end whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-login-brand px-4 py-2.5 text-sm text-login-brand-foreground sm:max-w-[70%]">{m.content}</div>
              : (
                <div key={i} className="flex max-w-full items-start gap-2.5 self-start">
                  <img src={robot} alt="" width={28} height={28} className="mt-0.5 h-7 w-7 shrink-0" />
                  <div className="ai-md min-w-0 flex-1 rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3 text-sm text-foreground">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                      table: ({ children }) => <div className="ai-table"><table>{children}</table></div>,
                    }}>{m.content}</ReactMarkdown>
                  </div>
                </div>
              ))}
            {busy && (
              <div className="flex items-center gap-2.5 self-start">
                <img src={robot} alt="" width={28} height={28} className="h-7 w-7 shrink-0" />
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />{tr("Aza AI ойланып жатыр...")}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input */}
        <div className="border-t border-border bg-card">
          <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className={cn("flex items-center gap-2 p-3 sm:px-6", wrap)}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={tr("Сұрағыңызды жазыңыз...")}
              className="h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-login-brand focus:ring-2 focus:ring-login-brand/30" />
            <button type="submit" disabled={busy || !text.trim()} aria-label={tr("Жіберу")} title={tr("Жіберу")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-login-brand text-login-brand-foreground transition-transform hover:scale-105 disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {!full && (
        <button onClick={() => setOpen(!open)} aria-label="Aza AI" aria-expanded={open}
          className="fixed bottom-6 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-login-brand shadow-lg ring-4 ring-background transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:right-6">
          {open ? <X className="h-5 w-5 text-login-brand-foreground" /> : <img src={robot} alt="" width={44} height={44} className="h-11 w-11" />}
        </button>
      )}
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
