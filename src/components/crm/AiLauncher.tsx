import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useServerFn } from "@tanstack/react-start";
import { askAza, type AiMsg, type AiMode, type AiLang } from "@/lib/ai.functions";
import { getSessionToken } from "@/lib/session";
import {
  BarChart3, Boxes, Lightbulb, Maximize2, Minimize2, Send, Wallet, X, EyeOff, ChevronLeft,
  Compass, Expand, Shrink, Loader2, Languages, RotateCcw, CalendarDays, Package, TrendingUp, ChevronRight, ChevronDown, Paperclip, Sparkles,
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
    { icon: BarChart3, label: "Осы айдағы жалпы сатылым қандай болды?" },
    { icon: CalendarDays, label: "Соңғы айдағы сатылымдармен салыстырыңыз" },
    { icon: Package, label: "Қай өнімдер ең көп сатылды?" },
    { icon: TrendingUp, label: "Жоғары табысты өнімдер тізімі" },
  ],
  assistant: [
    { icon: Compass, label: "Жаңа қызметкерді қалай тіркеймін?" },
    { icon: Boxes, label: "Қойма қалдығын қалай көремін?" },
    { icon: Wallet, label: "Кассаны жабу қалай жұмыс істейді?" },
    { icon: Package, label: "Тапсырыс қалай рәсімделеді?" },
  ],
  advice: [
    { icon: Lightbulb, label: "Айлық сатылымды қалай арттыруға болады?" },
    { icon: Boxes, label: "Қандай тауарларды бірінші сатып алу керек?" },
    { icon: Wallet, label: "Соңғы сатылымдардан қандай мәселелер көрінеді?" },
    { icon: TrendingUp, label: "Қай тауарлардың бағасын қайта қарау керек?" },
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
  const close = () => { setOpen(false); setFull(false); };

  if (open && full) return <FullChat {...{ tr, mode, setMode, aiLang, setLang, msgs, setMsgs, busy, send, text, setText, close, setFull, scrollRef }} />;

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
        <button onClick={() => { const o = !open; setOpen(o); if (o) setFull(true); }} aria-label="Aza AI" aria-expanded={open}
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

type FullProps = {
  tr: (s: string) => string; mode: AiMode; setMode: (m: AiMode) => void; aiLang: AiLang; setLang: (l: AiLang) => void;
  msgs: AiMsg[]; setMsgs: (m: AiMsg[]) => void; busy: boolean; send: (q: string) => Promise<void>;
  text: string; setText: (s: string) => void; close: () => void; setFull: (v: boolean) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
};

/** Full-screen Aza AI dashboard: decorated ivory canvas, mode pill + close at top-right, centered greeting, 2x2 prompts, floating input. */
function FullChat({ tr, mode, setMode, aiLang, setLang, msgs, setMsgs, busy, send, text, setText, close, setFull, scrollRef }: FullProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cur = MODES.find((m) => m.id === mode) ?? MODES[0]!;
  const empty = msgs.length === 0;
  return (
    <div className="ai-canvas fixed inset-x-0 bottom-0 top-16 z-20 flex flex-col overflow-hidden" role="dialog" aria-label="Aza AI">
      <div className="relative z-10 flex items-center justify-end gap-2 px-4 pt-5 sm:px-8">
        {!empty && <button onClick={() => setMsgs([])} aria-label={tr("Жаңа чат")} title={tr("Жаңа чат")} className="ai-pill grid h-11 w-11 place-items-center"><RotateCcw className="h-4 w-4" /></button>}
        <Select value={aiLang} onValueChange={(v) => setLang(v as AiLang)}>
          <SelectTrigger aria-label={tr("Жауап тілі")} className="ai-pill h-11 w-[5.75rem] gap-1.5 px-3 text-xs font-semibold"><SelectValue /></SelectTrigger>
          <SelectContent align="end" className="z-[60]">{AI_LANGS.map((l) => <SelectItem key={l.id} value={l.id} className="text-xs font-semibold">{l.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={mode} onValueChange={(v) => setMode(v as AiMode)}>
          <SelectTrigger aria-label={tr("Режим")} className="ai-pill h-11 w-auto gap-3 px-5 text-sm font-semibold [&>svg:last-child]:hidden">
            <cur.icon className="h-4 w-4 shrink-0" /><SelectValue /><ChevronDown className="h-4 w-4 shrink-0 opacity-70" />
          </SelectTrigger>
          <SelectContent align="end" className="z-[60]">
            {MODES.map(({ id, label }) => <SelectItem key={id} value={id} className="py-2">{tr(label)}</SelectItem>)}
          </SelectContent>
        </Select>
        <button onClick={() => setFull(false)} aria-label={tr("Қалыпты көрініс")} title={tr("Қалыпты көрініс")} className="ai-pill hidden h-11 w-11 place-items-center sm:grid"><Shrink className="h-4 w-4" /></button>
        <button onClick={close} aria-label={tr("Жабу")} title={tr("Жабу")} className="ai-pill grid h-11 w-11 place-items-center"><X className="h-5 w-5" /></button>
      </div>

      <div ref={scrollRef} className="relative z-10 min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pb-6 sm:px-6">
          {empty ? (
            <div className="flex flex-col items-center pt-2 text-center">
              <div className="relative">
                <div className="absolute inset-0 -m-3 rounded-full bg-login-brand/25 blur-xl" />
                <img src={robot} alt="" width={96} height={96} className="relative h-24 w-24" />
                <Sparkles className="absolute -right-4 -top-1 h-5 w-5 fill-login-brand text-login-brand" />
              </div>
              <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{tr("Сәлем!")} 👋</h2>
              <p className="mt-3 max-w-xl text-base text-muted-foreground">{tr("Мен — Aza AI. Кез келген сұрағыңызға жауап беруге дайынмын.")}</p>
              <div className="mt-8 grid w-full gap-3 rounded-[2rem] bg-card/80 p-3 shadow-soft backdrop-blur sm:grid-cols-2">
                {SUGGESTIONS[mode].map(({ icon: I, label }) => (
                  <button key={label} onClick={() => void send(tr(label))}
                    className="group flex items-center gap-4 rounded-full bg-card px-4 py-3 text-left text-sm font-medium shadow-sm ring-1 ring-border/60 transition-all hover:-translate-y-0.5 hover:shadow-md">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-login-brand/20"><I className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">{tr(label)}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          ) : msgs.map((m, i) => m.role === "user"
            ? <div key={i} className="max-w-[85%] self-end whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-login-brand px-4 py-2.5 text-sm text-login-brand-foreground sm:max-w-[70%]">{m.content}</div>
            : (
              <div key={i} className="flex max-w-full items-start gap-2.5 self-start">
                <img src={robot} alt="" width={32} height={32} className="mt-0.5 h-8 w-8 shrink-0" />
                <div className="ai-md min-w-0 flex-1 rounded-3xl rounded-tl-md bg-card px-4 py-3 text-sm text-foreground shadow-soft ring-1 ring-border/60">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ table: ({ children }) => <div className="ai-table"><table>{children}</table></div> }}>{m.content}</ReactMarkdown>
                </div>
              </div>
            ))}
          {busy && (
            <div className="flex items-center gap-2.5 self-start">
              <img src={robot} alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
              <div className="flex items-center gap-2 rounded-3xl bg-card px-4 py-2.5 text-sm text-muted-foreground shadow-soft"><Loader2 className="h-4 w-4 animate-spin" />{tr("Aza AI ойланып жатыр...")}</div>
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 px-4 pb-6 pt-2 sm:px-6">
        <form onSubmit={(e) => { e.preventDefault(); void send(text); }}
          className="mx-auto flex w-full max-w-5xl items-center gap-2 rounded-full border border-border bg-card py-2 pl-5 pr-2 shadow-soft">
          <Sparkles className="h-5 w-5 shrink-0 fill-login-brand text-login-brand" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={tr("Сұрағыңызды жазыңыз...")} autoFocus
            className="h-11 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground" />
          <input ref={fileRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setText(`${text ? text + " " : ""}[${tr("Тіркелген файл")}: ${f.name}]`); e.target.value = ""; }} />
          <button type="button" onClick={() => fileRef.current?.click()} aria-label={tr("Файл тіркеу")} title={tr("Файл тіркеу")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><Paperclip className="h-5 w-5" /></button>
          <button type="submit" disabled={busy || !text.trim()} aria-label={tr("Жіберу")} title={tr("Жіберу")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-login-brand text-login-brand-foreground shadow-sm transition-transform hover:scale-105 disabled:opacity-60"><Send className="h-5 w-5" /></button>
        </form>
      </div>
    </div>
  );
}
