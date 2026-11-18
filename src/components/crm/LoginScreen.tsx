import { t, useLanguage } from "@/lib/i18n";
import { useState } from "react";
import { ArrowLeft, Check, Loader2, LogIn, ShieldCheck, ShoppingBag, Store, User } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { loginSeller } from "@/lib/auth.functions";
import { setSession } from "@/lib/session";
import devices from "@/assets/login-devices.png";

type Role = "seller" | "admin";

export function LoginScreen() {
  useLanguage();
  const login = useServerFn(loginSeller);
  const [role, setRole] = useState<Role>("seller");
  const [id, setId] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim()) return setErr(t("Жеке ID-ді енгізіңіз"));
    setBusy(true);
    setErr("");
    try {
      const r = await login({ data: { sellerId: id, role } });
      if (r.ok) setSession(r.seller);
      else setErr(r.error);
    } catch {
      setErr(t("Серверге қосылу мүмкін болмады. Қайталап көріңіз."));
    } finally {
      setBusy(false);
    }
  };

  const roles = [
    { key: "seller" as const, icon: Store, title: t("Сатушы"), desc: t("Сатылымдар мен тауарларды басқару") },
    { key: "admin" as const, icon: ShieldCheck, title: t("Администратор"), desc: t("Жүйені толық басқару") },
  ];

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-muted px-4 py-10 font-login">
      {/* page decorations */}
      <div aria-hidden className="login-wave pointer-events-none absolute -right-32 -top-48 h-[30rem] w-[22rem] rotate-[25deg] rounded-[45%]" />
      <div aria-hidden className="login-wave pointer-events-none absolute -bottom-40 -left-32 h-[22rem] w-[30rem] -rotate-[15deg] rounded-[50%] opacity-90" />
      <div aria-hidden className="pointer-events-none absolute -left-40 top-40 h-[40rem] w-[40rem] rounded-full border border-border" />
      <div aria-hidden className="pointer-events-none absolute -right-60 top-10 h-[50rem] w-[50rem] rounded-full border border-border" />

      <div className="relative grid w-full max-w-[60rem] overflow-hidden rounded-[2.25rem] bg-card shadow-soft md:grid-cols-[1fr_1.06fr]">
        <section className="relative flex flex-col overflow-hidden bg-gradient-to-b from-secondary to-card px-8 pt-10 sm:px-12">
          <div className="flex items-center gap-4">
            <span className="grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-[1.25rem] bg-login-brand text-login-brand-foreground shadow-soft">
              <ShoppingBag className="h-9 w-9" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-[2rem] font-bold leading-none tracking-tight">Aza <span className="text-login-brand">Market</span></p>
              <p className="mt-1.5 text-sm text-muted-foreground">{t("Телефон аксессуарлары")}</p>
            </div>
          </div>
          <h1 className="mt-9 text-[2.15rem] font-bold leading-[1.2] tracking-tight">{t("Сәлем! Жұмысқа қош келдіңіз. 💚")}</h1>
          <p className="mt-6 border-l-[3px] border-login-brand pl-4 text-[0.95rem] leading-relaxed text-muted-foreground">{t(" Бүгінгі сатылымыңыз ")}<b className="font-bold text-foreground">50 000 ₸</b>{t("-ден асса — бізден ")}<b className="font-bold text-foreground">{t("арнайы бонус")}</b>{t(", ал ")}<b className="font-bold text-foreground">70 000 ₸</b>{t("-ден асса — бонуспен бірге дәмді кешкі ас та бізден! ")}</p>
          <div className="relative mt-6 flex flex-1 items-end justify-center">
            <div aria-hidden className="login-wave absolute -bottom-10 -left-20 h-28 w-[130%] -rotate-[8deg] rounded-[50%] opacity-80" />
            <img src={devices} alt={t("Телефон, құлаққап және зарядтағыш")} width={1024} height={1024} className="relative -mb-2 w-[78%] max-w-[22rem] drop-shadow-xl" />
          </div>
        </section>

        <form onSubmit={submit} className="flex flex-col px-8 py-10 sm:px-12">
          <h2 className="text-[2.35rem] font-bold leading-tight tracking-tight">{t("Қош келдіңіз!")}</h2>
          <p className="mt-2 text-[1.05rem] text-muted-foreground">{t("Жүйеге кіру үшін өз рөліңізді таңдаңыз")}</p>

          <div className="mt-7 grid grid-cols-2 gap-4" role="radiogroup">
            {roles.map((r) => {
              const on = role === r.key;
              return (
                <button key={r.key} type="button" role="radio" aria-checked={on} onClick={() => setRole(r.key)}
                  className={`relative flex min-h-[7.5rem] flex-col items-center justify-center rounded-[1.25rem] p-4 text-center transition ${on ? "bg-login-brand text-login-brand-foreground shadow-lg" : "border border-border bg-card shadow-soft hover:border-login-brand"}`}>
                  {on && <span className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full border-2 border-card bg-login-brand text-login-brand-foreground"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                  <r.icon className={`h-9 w-9 ${on ? "" : "text-muted-foreground"}`} strokeWidth={1.8} />
                  <span className="mt-2 text-base font-bold">{r.title}</span>
                  <span className={`mt-1 text-xs leading-snug ${on ? "opacity-90" : "text-muted-foreground"}`}>{r.desc}</span>
                </button>
              );
            })}
          </div>

          <label htmlFor="sid" className="mt-7 text-base font-bold">{t("Жеке ID")}</label>
          <div className="relative mt-3">
            <User className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 fill-muted-foreground text-muted-foreground" />
            <input id="sid" value={id} onChange={(e) => setId(e.target.value)} placeholder={t("Мысалы, 24B000000")} autoFocus autoComplete="username" aria-invalid={!!err}
              className="h-[3.25rem] w-full rounded-full border border-input bg-card pl-12 pr-4 text-base outline-none placeholder:text-muted-foreground focus:border-login-brand" />
          </div>
          {err && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{err}</p>}

          <button type="submit" disabled={busy} className="mt-6 inline-flex h-[3.25rem] w-full items-center justify-center gap-3 rounded-full bg-login-brand text-lg font-semibold text-login-brand-foreground shadow-md transition hover:opacity-90 disabled:opacity-60">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}{t(" Жүйеге кіру ")}</button>

          <div className="mt-7 flex items-center gap-4">
            <span className="h-px flex-1 bg-border" />
            <button type="button" onClick={() => { setRole("seller"); setId(""); setErr(""); }} className="inline-flex items-center gap-2 text-base font-semibold text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />{t(" Артқа ")}</button>
            <span className="h-px flex-1 bg-border" />
          </div>
          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 fill-muted-foreground text-card" />{t(" Қауіпсіздік — біздің басымдылығымыз ")}</p>
        </form>
      </div>
    </div>
  );
}
