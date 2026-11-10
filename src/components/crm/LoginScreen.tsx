import { useState } from "react";
import { ArrowLeft, Check, Loader2, LogIn, ShieldCheck, ShoppingBag, Store, User } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { loginSeller } from "@/lib/auth.functions";
import { setSession } from "@/lib/session";
import accessories from "@/assets/login-accessories.jpg";

type Role = "seller" | "admin";

export function LoginScreen() {
  const login = useServerFn(loginSeller);
  const [role, setRole] = useState<Role>("seller");
  const [id, setId] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim()) return setErr("Жеке ID-ді енгізіңіз");
    setBusy(true);
    setErr("");
    try {
      const r = await login({ data: { sellerId: id } });
      if (r.ok) setSession(r.seller);
      else setErr(r.error);
    } catch {
      setErr("Серверге қосылу мүмкін болмады. Қайталап көріңіз.");
    } finally {
      setBusy(false);
    }
  };

  const roles = [
    { key: "seller" as const, icon: Store, title: "Сатушы", desc: "Сатылымдар мен тауарларды басқару" },
    { key: "admin" as const, icon: ShieldCheck, title: "Администратор", desc: "Жүйені толық басқару" },
  ];

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-muted px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-accent/70 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-40 h-[26rem] w-[26rem] rounded-full bg-accent/60 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-card shadow-soft md:grid-cols-2">
        <section className="relative overflow-hidden bg-secondary p-8 sm:p-10">
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-[140%] -rotate-6 rounded-[50%] bg-accent/50" />
          <div className="relative">
            <div className="flex items-center gap-4">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-accent text-accent-foreground">
                <ShoppingBag className="h-8 w-8" />
              </span>
              <div>
                <p className="text-3xl font-extrabold tracking-tight">Aza <span className="text-accent drop-shadow-sm">Market</span></p>
                <p className="text-sm text-muted-foreground">Телефон аксессуарлары</p>
              </div>
            </div>
            <img src={accessories} alt="Телефон аксессуарлары" width={1024} height={640} className="mt-6 w-full rounded-2xl object-cover" />
            <h1 className="mt-6 text-3xl font-extrabold leading-tight sm:text-4xl">Сәлем! Жұмысқа қош келдіңіз. 💚</h1>
            <p className="mt-5 border-l-4 border-accent pl-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Бүгінгі сатылымыңыз <b className="text-foreground">50 000 ₸</b>-ден асса — бізден <b className="text-foreground">арнайы бонус</b>, ал <b className="text-foreground">70 000 ₸</b>-ден асса — бонуспен бірге дәмді кешкі ас та бізден!
            </p>
          </div>
        </section>

        <form onSubmit={submit} className="flex flex-col p-8 sm:p-10">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Қош келдіңіз!</h2>
          <p className="mt-2 text-muted-foreground">Жүйеге кіру үшін өз рөліңізді таңдаңыз</p>

          <div className="mt-6 grid grid-cols-2 gap-4" role="radiogroup">
            {roles.map((r) => {
              const on = role === r.key;
              return (
                <button key={r.key} type="button" role="radio" aria-checked={on} onClick={() => setRole(r.key)}
                  className={`relative flex flex-col items-center rounded-2xl border-2 p-4 text-center transition ${on ? "border-accent bg-primary text-primary-foreground shadow-glow" : "border-border bg-card hover:border-accent"}`}>
                  {on && <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-accent text-accent-foreground"><Check className="h-4 w-4" /></span>}
                  <r.icon className="h-8 w-8" />
                  <span className="mt-2 font-bold">{r.title}</span>
                  <span className={`mt-1 text-xs ${on ? "opacity-80" : "text-muted-foreground"}`}>{r.desc}</span>
                </button>
              );
            })}
          </div>

          <label htmlFor="sid" className="mt-6 font-bold">Жеке ID</label>
          <div className="relative mt-2">
            <User className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input id="sid" value={id} onChange={(e) => setId(e.target.value)} placeholder="Мысалы, 24B000000" autoFocus autoComplete="username" aria-invalid={!!err}
              className="h-14 w-full rounded-full border border-input bg-card pl-12 pr-4 text-base outline-none focus:border-accent focus:ring-2 focus:ring-ring" />
          </div>
          {err && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{err}</p>}

          <button type="submit" disabled={busy} className="mt-5 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />} Жүйеге кіру
          </button>

          <div className="mt-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <button type="button" onClick={() => { setRole("seller"); setId(""); setErr(""); }} className="inline-flex items-center gap-2 font-semibold text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> Артқа
            </button>
            <span className="h-px flex-1 bg-border" />
          </div>
          <p className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4" /> Қауіпсіздік — біздің басымдылығымыз
          </p>
        </form>
      </div>
    </div>
  );
}
