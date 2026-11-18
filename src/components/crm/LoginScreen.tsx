import { t, useLanguage } from "@/lib/i18n";
import { useState } from "react";
import { Eye, EyeOff, Loader2, Lock, ShoppingBag, User } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { loginSeller } from "@/lib/auth.functions";
import { setSession } from "@/lib/session";

export function LoginScreen() {
  useLanguage();
  const login = useServerFn(loginSeller);
    const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim()) return setErr(t("Логинді енгізіңіз"));
    if (!pw) return setErr(t("Құпиясөзді енгізіңіз"));
    setBusy(true);
    setErr("");
    try {
      const r = await login({ data: { username: id, password: pw } });
      if (r.ok) setSession(r.seller);
      else setErr(t(r.error));
    } catch {
      setErr(t("Серверге қосылу мүмкін болмады. Қайталап көріңіз."));
    } finally {
      setBusy(false);
    }
  };

  const field = "h-12 w-full rounded-xl border border-input bg-card pl-11 text-[0.95rem] outline-none transition placeholder:text-muted-foreground focus:border-login-brand focus:ring-4 focus:ring-login-brand/30";

  return (
    <div className="grid min-h-screen place-items-center login-backdrop px-4 py-8 font-login text-foreground sm:px-8">
      <div className="grid w-full max-w-[68rem] gap-4 rounded-[2rem] border border-login-brand/25 bg-card/90 p-3 shadow-[0_30px_80px_-30px_color-mix(in_oklab,var(--login-brand)_55%,transparent)] backdrop-blur md:grid-cols-[1fr_1fr] md:p-4 lg:p-5">
        <section className="relative hidden min-h-[36rem] flex-col justify-between overflow-hidden rounded-[1.5rem] bg-login-dark p-10 text-login-dark-foreground md:flex lg:p-12">
          <div aria-hidden className="login-glow absolute inset-0" />
          <div aria-hidden className="login-bars absolute inset-x-0 bottom-0 h-1/2" />
          <div className="relative flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-login-brand text-login-brand-foreground"><ShoppingBag className="h-5 w-5" /></span>
            <span className="text-lg font-semibold tracking-tight">Aza <span className="text-login-brand">Market</span></span>
          </div>
          <div className="relative max-w-sm">
            <h1 className="text-[2.6rem] font-extrabold leading-[1.08] tracking-[-0.035em] lg:text-5xl">{t("Бизнесті ақылды басқарыңыз.")}</h1>
            <p className="mt-5 text-base opacity-70">{t("Бір платформа. Толық бақылау. Дұрыс шешімдер.")}</p>
          </div>
        </section>

        <form onSubmit={submit} className="flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-16">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-login-brand text-login-brand-foreground shadow-soft"><ShoppingBag className="h-6 w-6" /></span>
          <h2 className="mt-6 text-[2.1rem] font-extrabold leading-[1.15] tracking-[-0.03em]">{t("Жұмысқа қош келдіңіз!")}</h2>
          <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">{t("Бүгінгі күніңізге сәттілік! Логин мен құпиясөзді енгізіңіз")}</p>
          <div className="my-7 h-px bg-border" />

          <label htmlFor="sid" className="text-sm font-semibold text-foreground/80">{t("Логин")}</label>
          <div className="relative mt-2">
            <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="sid" value={id} onChange={(e) => setId(e.target.value)} placeholder="aigerim" autoCapitalize="none" autoComplete="username" aria-invalid={!!err} className={`${field} pr-4`} />
          </div>

          <label htmlFor="pw" className="mt-5 text-sm font-semibold text-foreground/80">{t("Құпиясөз")}</label>
          <div className="relative mt-2">
            <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="pw" type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" autoComplete="current-password" className={`${field} pr-12`} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={t("Құпиясөзді көрсету")} aria-pressed={show}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {err && <p role="alert" className="mt-3 text-sm font-medium text-destructive">{err}</p>}

          <button type="submit" disabled={busy} className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-login-brand text-base font-semibold text-login-brand-foreground shadow-glow transition hover:-translate-y-0.5 hover:brightness-95 active:translate-y-0 active:scale-[0.99] disabled:opacity-60">
            {busy && <Loader2 className="h-5 w-5 animate-spin" />}{t(" Жүйеге кіру ")}
          </button>
        </form>
      </div>
    </div>
  );
}
