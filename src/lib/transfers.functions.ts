import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { quote } from "./transfer";

export type TransferStatus = { reference: string; status: "pending" | "success" | "failed"; message: string | null; receipt: string | null };

export const startTransfer = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    senderPhone: z.string().min(9).max(20),
    receiverName: z.string().trim().min(1).max(100),
    receiverPhone: z.string().trim().min(5).max(20),
    receiveMethod: z.string().min(1).max(50),
    amount: z.number().int().min(10).max(150000),
  }).parse(d))
  .handler(async ({ data }): Promise<{ ok: true; id: string; reference: string } | { ok: false; message: string }> => {
    const { mpesaConfig, normalizeKePhone, stkPush } = await import("./mpesa.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cfg = mpesaConfig();
    if (!cfg) return { ok: false, message: "M-PESA payments aren't set up yet. Please try again later." };
    const phone = normalizeKePhone(data.senderPhone);
    if (!phone) return { ok: false, message: "Enter a valid Safaricom number, e.g. 0712 345 678." };
    const q = quote(data.amount, "SSP");
    const reference = `TP${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase()}`;
    const { data: row, error } = await supabaseAdmin.from("transfers").insert({
      reference, sender_phone: phone, receiver_name: data.receiverName, receiver_phone: data.receiverPhone,
      receive_method: data.receiveMethod, amount_kes: q.amount, fee_kes: q.fee, total_kes: q.total, receives_ssp: q.receives,
    }).select("id").single();
    if (error || !row) { console.error(error); return { ok: false, message: "Could not create the transfer. Please try again." }; }
    try {
      const r = await stkPush(cfg, { phone, amount: q.total, reference });
      if (!r.ok) {
        await supabaseAdmin.from("transfers").update({ status: "failed", status_message: r.message, updated_at: new Date().toISOString() }).eq("id", row.id);
        return { ok: false, message: r.message };
      }
      await supabaseAdmin.from("transfers").update({ checkout_request_id: r.checkoutRequestId }).eq("id", row.id);
    } catch (e) {
      console.error(e);
      await supabaseAdmin.from("transfers").update({ status: "failed", status_message: "Couldn't reach M-PESA." }).eq("id", row.id);
      return { ok: false, message: "Couldn't reach M-PESA. Please try again." };
    }
    return { ok: true, id: row.id, reference };
  });

export const getTransferStatus = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid().optional(), reference: z.string().max(40).optional() }).parse(d))
  .handler(async ({ data }): Promise<TransferStatus | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { mpesaConfig, stkQuery, failureMessage, isProcessingQuery } = await import("./mpesa.server");
    let qb = supabaseAdmin.from("transfers").select("id,reference,status,status_message,mpesa_receipt,checkout_request_id,created_at");
    if (data.id) qb = qb.eq("id", data.id);
    else if (data.reference) qb = qb.eq("reference", data.reference.trim().toUpperCase());
    else return null;
    const { data: t } = await qb.maybeSingle();
    if (!t) return null;
    let status = t.status as TransferStatus["status"];
    let message = t.status_message;
    const age = Date.now() - new Date(t.created_at).getTime();
    // Fallback if the callback is slow: ask M-PESA directly after 20s, give up after 3 minutes.
    if (status === "pending" && t.checkout_request_id && age > 20_000) {
      const cfg = mpesaConfig();
      const r = cfg ? await stkQuery(cfg, t.checkout_request_id).catch(() => null) : null;
      if (r && !isProcessingQuery(r)) {
        status = r.code === 0 ? "success" : "failed";
        message = r.code === 0 ? "Payment received." : failureMessage(r.code, r.desc);
      } else if (age > 180_000) {
        status = "failed"; message = "The payment timed out. No money was taken.";
      }
      if (status !== "pending") {
        await supabaseAdmin.from("transfers").update({ status, status_message: message, updated_at: new Date().toISOString() }).eq("id", t.id).eq("status", "pending");
      }
    }
    return { reference: t.reference, status, message, receipt: t.mpesa_receipt };
  });
