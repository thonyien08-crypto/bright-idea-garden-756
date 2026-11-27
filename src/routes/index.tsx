import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { quote, type Currency, FEE_KES } from "../lib/transfer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ThonPay — Send money from Kenya to South Sudan" },
      { name: "description", content: "Send money from Kenya to South Sudan. Pay with M-PESA, receive on MTN MoMo, m-Gurush, bank or cash agent." },
      { property: "og:title", content: "ThonPay — Send Money. Pay Less. Receive Easily." },
      { property: "og:description", content: "Fast, low-fee transfers from Kenya to South Sudan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const fmt = (n: number, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const payMethods = ["M-PESA", "Bank transfer", "Other mobile money"];
const receiveMethods = ["MTN Mobile Money", "m-Gurush", "Bank account", "Cash agent pickup"];

function Index() {
  const [amount, setAmount] = useState("5000");
  const [currency, setCurrency] = useState<Currency>("SSP");
  const q = quote(Number(amount), currency);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-[family-name:var(--font-display)] text-2xl font-bold">Thon<span className="text-gold">Pay</span></span>
        <nav className="hidden gap-8 text-sm font-medium sm:flex">
          <a href="#send">Send</a><a href="#how">How it works</a><a href="#track">Track</a>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <p className="mb-4 inline-block rounded-full bg-secondary px-4 py-1 text-sm font-semibold">Kenya → South Sudan</p>
          <h1 className="font-[family-name:var(--font-display)] text-5xl font-bold leading-[1.05] md:text-7xl">
            Send money.<br />Pay less.<br /><span className="text-primary italic">Receive easily.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            Pay with M-PESA in Nairobi or Kakuma. Your family in Juba receives it on mobile money in minutes — no long trips, no hidden charges.
          </p>
          <div className="mt-8 flex flex-wrap gap-6 text-sm">
            <div><b className="block text-2xl">KSh {FEE_KES}</b>flat fee</div>
            <div><b className="block text-2xl">Minutes</b>to arrive</div>
            <div><b className="block text-2xl">4 ways</b>to receive</div>
          </div>
        </div>

        <div className="rounded-3xl bg-primary p-7 text-primary-foreground shadow-2xl">
          <h2 className="text-lg font-semibold">Transfer calculator</h2>
          <label className="mt-5 block text-sm opacity-80" htmlFor="calc-amount">You send (KES)</label>
          <input id="calc-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
            className="mt-1 w-full rounded-xl bg-primary-foreground/10 px-4 py-3 text-3xl font-bold outline-hidden focus:ring-2 focus:ring-gold" />
          <div className="mt-4 flex gap-2">
            {(["SSP", "USD"] as const).map((c) => (
              <button key={c} onClick={() => setCurrency(c)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${currency === c ? "bg-gold text-accent-foreground" : "bg-primary-foreground/10"}`}>{c}</button>
            ))}
          </div>
          <dl className="mt-6 space-y-2 text-sm">
            <Row k="Transfer fee" v={`KSh ${fmt(q.fee)}`} />
            <Row k="Total you pay" v={`KSh ${fmt(q.total)}`} />
            <Row k="Exchange rate" v={`1 KES = ${q.rate} ${currency}`} />
          </dl>
          <div className="mt-5 rounded-2xl bg-gold p-4 text-accent-foreground">
            <p className="text-sm">Receiver gets</p>
            <p className="text-3xl font-bold">{fmt(q.receives, currency === "USD" ? 2 : 0)} {currency}</p>
          </div>
          <p className="mt-3 text-xs opacity-70">Sample rates for demonstration only.</p>
        </div>
      </section>

      <section id="how" className="bg-secondary py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[["Sign up", "Name, phone and national ID or passport."], ["Add receiver", "Their name, phone and how they want to receive."], ["Pay", "Use M-PESA, bank or mobile money in Kenya."], ["Delivered", "SMS to both of you with a reference number."]].map(([t, d], i) => (
              <div key={t} className="rounded-2xl bg-card p-6">
                <span className="font-[family-name:var(--font-display)] text-4xl text-gold">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SendFlow />
      <Track />

      <footer className="border-t border-border py-10 text-center text-sm text-muted-foreground">
        © ThonPay · This is a demo. No real money is moved.
      </footer>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><dt className="opacity-80">{k}</dt><dd className="font-semibold">{v}</dd></div>;
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block text-sm font-medium">{label}
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-input bg-background px-4 py-3 outline-hidden focus:ring-2 focus:ring-ring" />
    </label>
  );
}

function SendFlow() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", phone: "", receive: receiveMethods[0]!, amount: "5000", pay: payMethods[0]! });
  const [ref, setRef] = useState("");
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const q = quote(Number(f.amount), "SSP");
  const canNext = step === 0 ? f.name.trim() && f.phone.trim() : step === 1 ? q.amount > 0 : true;

  return (
    <section id="send" className="mx-auto max-w-3xl px-6 py-20">
      <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold">Send money</h2>
      <div className="mt-6 flex gap-2">{["Receiver", "Amount", "Payment", "Done"].map((s, i) => (
        <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`} />
      ))}</div>
      <div className="mt-8 rounded-3xl border border-border bg-card p-7">
        {step === 0 && (
          <div className="space-y-4">
            <Field label="Receiver's full name" value={f.name} onChange={set("name")} placeholder="e.g. Akol Deng" />
            <Field label="Receiver's phone (South Sudan)" value={f.phone} onChange={set("phone")} placeholder="+211 9…" />
            <p className="text-sm font-medium">How will they receive it?</p>
            <Choices options={receiveMethods} value={f.receive} onChange={set("receive")} />
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <Field label="Amount to send (KES)" value={f.amount} onChange={(v) => set("amount")(v.replace(/[^0-9]/g, ""))} />
            <dl className="space-y-2 rounded-2xl bg-muted p-4 text-sm">
              <Row k="Transfer fee" v={`KSh ${fmt(q.fee)}`} /><Row k="Total" v={`KSh ${fmt(q.total)}`} />
              <Row k={`${f.name || "Receiver"} gets`} v={`${fmt(q.receives)} SSP`} />
            </dl>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm font-medium">Pay KSh {fmt(q.total)} with</p>
            <Choices options={payMethods} value={f.pay} onChange={set("pay")} />
          </div>
        )}
        {step === 3 && (
          <div className="text-center">
            <p className="text-5xl">✓</p>
            <h3 className="mt-3 text-2xl font-bold">Transfer sent</h3>
            <p className="mt-2 text-muted-foreground">{fmt(q.receives)} SSP to {f.name} via {f.receive}.</p>
            <p className="mt-4 inline-block rounded-xl bg-secondary px-4 py-2 font-mono font-semibold">Ref: {ref}</p>
          </div>
        )}
        <div className="mt-8 flex justify-between">
          {step > 0 && step < 3 ? <button onClick={() => setStep(step - 1)} className="rounded-full px-5 py-2.5 font-semibold">Back</button> : <span />}
          {step < 3 ? (
            <button disabled={!canNext} onClick={() => { if (step === 2) setRef(`TP${Date.now().toString(36).toUpperCase()}`); setStep(step + 1); }}
              className="rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground disabled:opacity-40">
              {step === 2 ? "Confirm & pay" : "Continue"}
            </button>
          ) : (
            <button onClick={() => { setStep(0); setF({ ...f, name: "", phone: "" }); }} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground">Send another</button>
          )}
        </div>
      </div>
    </section>
  );
}

function Choices({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">{options.map((o) => (
      <button key={o} type="button" onClick={() => onChange(o)}
        className={`rounded-xl border px-4 py-3 text-left font-medium ${value === o ? "border-primary bg-secondary ring-2 ring-primary" : "border-input"}`}>{o}</button>
    ))}</div>
  );
}

function Track() {
  const [ref, setRef] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <section id="track" className="bg-primary py-20 text-primary-foreground">
      <div className="mx-auto max-w-3xl px-6">
        <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold">Track a transfer</h2>
        <div className="mt-6 flex gap-2">
          <input aria-label="Reference number" value={ref} onChange={(e) => { setRef(e.target.value); setShown(false); }} placeholder="Enter reference, e.g. TP…"
            className="min-w-0 flex-1 rounded-full bg-primary-foreground/10 px-5 py-3 outline-hidden" />
          <button onClick={() => setShown(!!ref.trim())} className="shrink-0 rounded-full bg-gold px-6 py-3 font-semibold text-accent-foreground">Track</button>
        </div>
        {shown && (
          <ol className="mt-8 space-y-3">
            {["Payment received", "Sent to South Sudan partner", "Delivered to receiver"].map((s, i) => (
              <li key={s} className="flex items-center gap-3"><span className={`h-3 w-3 rounded-full ${i < 2 ? "bg-gold" : "bg-primary-foreground/30"}`} />{s}{i === 2 && <span className="text-sm opacity-70">— pending</span>}</li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
