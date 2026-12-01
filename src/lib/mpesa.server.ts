// Safaricom Daraja (M-PESA Express / STK push) helpers. Server only.
const APP_URL = "https://thonpays.lovable.app";

export function mpesaConfig() {
  const env = process.env["MPESA_ENV"] === "production" ? "production" : "sandbox";
  const cfg = {
    env,
    key: process.env["MPESA_CONSUMER_KEY"]?.trim(),
    secret: process.env["MPESA_CONSUMER_SECRET"]?.trim(),
    shortcode: process.env["MPESA_SHORTCODE"]?.trim(),
    passkey: process.env["MPESA_PASSKEY"]?.trim(),
    token: process.env["MPESA_CALLBACK_TOKEN"],
    base: env === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke",
    // Daraja must reach a stable public URL for both sandbox and production callbacks.
    appUrl: APP_URL,
  };
  if (!cfg.key || !cfg.secret || !cfg.shortcode || !cfg.passkey || !cfg.token) return null;
  return cfg as typeof cfg & { key: string; secret: string; shortcode: string; passkey: string; token: string };
}
type Cfg = NonNullable<ReturnType<typeof mpesaConfig>>;

async function accessToken(c: Cfg) {
  const res = await fetch(`${c.base}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${btoa(`${c.key}:${c.secret}`)}` },
  });
  if (!res.ok) throw new Error(`M-PESA auth failed (${res.status})`);
  return ((await res.json()) as { access_token: string }).access_token;
}

function stamp(c: Cfg) {
  const d = new Date(Date.now() + 3 * 3600_000); // Nairobi time
  const ts = d.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  return { ts, password: btoa(`${c.shortcode}${c.passkey}${ts}`) };
}

export function normalizeKePhone(input: string) {
  const d = input.replace(/\D/g, "");
  const m = d.match(/^(?:254|0)?([17]\d{8})$/);
  return m ? `254${m[1]}` : null;
}

export async function stkPush(c: Cfg, p: { phone: string; amount: number; reference: string }) {
  const { ts, password } = stamp(c);
  const res = await fetch(`${c.base}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken(c)}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: c.shortcode, Password: password, Timestamp: ts,
      TransactionType: "CustomerPayBillOnline", Amount: p.amount,
      PartyA: p.phone, PartyB: c.shortcode, PhoneNumber: p.phone,
      CallBackURL: `${c.appUrl}/api/public/mpesa/callback?token=${encodeURIComponent(c.token)}`,
      AccountReference: p.reference, TransactionDesc: "ThonPay transfer",
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { ResponseCode?: string; CheckoutRequestID?: string; errorMessage?: string };
  if (!res.ok || body.ResponseCode !== "0" || !body.CheckoutRequestID) {
    console.error("STK push failed", res.status, body);
    return { ok: false as const, message: body.errorMessage ?? "M-PESA could not start the payment." };
  }
  return { ok: true as const, checkoutRequestId: body.CheckoutRequestID };
}

export async function stkQuery(c: Cfg, checkoutRequestId: string) {
  const { ts, password } = stamp(c);
  const res = await fetch(`${c.base}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken(c)}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: c.shortcode, Password: password, Timestamp: ts, CheckoutRequestID: checkoutRequestId }),
  });
  const body = (await res.json().catch(() => ({}))) as { ResultCode?: string | number; ResultDesc?: string };
  if (body.ResultCode === undefined) return null; // still processing
  return { code: Number(body.ResultCode), desc: body.ResultDesc ?? "" };
}

export function isProcessingQuery(result: { code: number; desc: string } | null) {
  return result !== null && (result.code === 4999 || /still under processing/i.test(result.desc));
}

export function failureMessage(code: number, desc: string) {
  if (code === 1032) return "You cancelled the M-PESA prompt.";
  if (code === 1) return "Not enough M-PESA balance.";
  if (code === 2001) return "Wrong M-PESA PIN entered.";
  if (code === 1037) return "Your phone didn't respond to the M-PESA prompt.";
  return desc || "The payment failed.";
}
