import { t, useLanguage } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { loginLockStatus, loginSeller } from "@/lib/auth.functions";
import { setSession } from "@/lib/session";
import logoDark from "@/assets/aza-logo-dark.png.asset.json";
import logoLight from "@/assets/aza-logo-light.png.asset.json";

export function LoginScreen() {
  useLanguage();
  const login = useServerFn(loginSeller);
    const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!left) return;
    const iv = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) { setErr(""); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [!!left]);
  const locked = left > 0;
  const lockStatus = useServerFn(loginLockStatus);
  // Restore the remembered login name; the lock itself is decided only by the server.
  useEffect(() => { const last = localStorage.getItem("aza-last-login"); if (last) setId(last); }, []);
  useEffect(() => {
    const name = id.trim();
    if (name.length < 3) return;
    const h = setTimeout(() => {
      lockStatus({ data: { username: name } }).then((r) => {
        if (r.lockedSec > 0) { setLeft(r.lockedSec); setErr(t(r.error ?? "")); }
      }).catch(() => {});
    }, 300);
    return () => clearTimeout(h);
  }, [id, lockStatus]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim()) return setErr(t("Логинді енгізіңіз"));
    if (!pw) return setErr(t("Құпиясөзді енгізіңіз"));
    setBusy(true);
    setErr("");
    try {
      localStorage.setItem("aza-last-login", id.trim());
      const r = await login({ data: { username: id, password: pw } });
      if (r.ok) setSession(r.seller);
      else {
        setErr(t(r.error));
        if ("lockedSec" in r && r.lockedSec) setLeft(r.lockedSec);
      }
    } catch {
      setErr(t("Серверге қосылу мүмкін болмады. Қайталап көріңіз."));
    } finally {
      setBusy(false);
    }
  };

  const field = "h-12 w-full rounded-xl border border-input bg-card pl-11 text-[0.95rem] outline-none transition placeholder:text-muted-foreground focus:border-login-brand focus:ring-4 focus:ring-login-brand/30";

  return (
    <div className="grid min-h-screen place-items-center login-backdrop px-4 py-8 font-login text-foreground sm:px-8">
      <div className="grid w-full max-w-[68rem] gap-4 rounded-[2rem] border border-border bg-card p-3 shadow-soft md:grid-cols-[1fr_1fr] md:p-4 lg:p-5">
        <section className="relative hidden min-h-[36rem] flex-col justify-between overflow-hidden rounded-[1.5rem] bg-login-dark p-10 text-login-dark-foreground md:flex lg:p-12">
          <div aria-hidden className="login-glow absolute inset-0" />
          <div aria-hidden className="login-bars absolute inset-x-0 bottom-0 h-1/2" />
          <div className="relative flex items-center gap-3">
            <img src={logoLight.url} alt="Aza Market" width={987} height={328} className="h-12 w-auto" />
          </div>
          <div className="relative max-w-sm">
            <h1 className="text-[2.6rem] font-extrabold leading-[1.08] tracking-[-0.035em] lg:text-5xl">{t("Бизнесті ақылды басқарыңыз.")}</h1>
            <p className="mt-5 text-base opacity-70">{t("Бір платформа. Толық бақылау. Дұрыс шешімдер.")}</p>
          </div>
        </section>

        <form onSubmit={submit} className="flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-16">
          <img src={logoDark.url} alt="Aza Market" width={987} height={328} className="h-11 w-auto self-start" />
          <h2 className="mt-6 text-[2.1rem] font-extrabold leading-[1.15] tracking-[-0.03em]">{t("Жұмысқа қош келдіңіз!")}</h2>
          <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">{t("Бүгінгі күніңізге сәттілік! Логин мен құпиясөзді енгізіңіз")}</p>
          <div className="my-7 h-px bg-border" />

          <label htmlFor="sid" className="text-sm font-semibold text-foreground/80">{t("Логин")}</label>
          <div className="relative mt-2">
            <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="sid" value={id} onChange={(e) => setId(e.target.value)} placeholder="username" autoCapitalize="none" autoComplete="username" aria-invalid={!!err} className={`${field} pr-4`} />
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

          <button type="submit" disabled={busy || locked} className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-login-brand text-base font-semibold text-login-brand-foreground shadow-glow transition hover:-translate-y-0.5 hover:brightness-95 active:translate-y-0 active:scale-[0.99] disabled:opacity-60">
            {busy && <Loader2 className="h-5 w-5 animate-spin" />}{locked ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : t(" Жүйеге кіру ")}
          </button>
        </form>
      </div>
    </div>
  );
}
