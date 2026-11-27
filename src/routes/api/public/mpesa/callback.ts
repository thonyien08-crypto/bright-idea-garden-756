import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({
  Body: z.object({
    stkCallback: z.object({
      CheckoutRequestID: z.string(),
      ResultCode: z.coerce.number(),
      ResultDesc: z.string().optional(),
      CallbackMetadata: z.object({ Item: z.array(z.object({ Name: z.string(), Value: z.unknown().optional() })) }).optional(),
    }),
  }),
});

export const Route = createFileRoute("/api/public/mpesa/callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { mpesaConfig, failureMessage } = await import("@/lib/mpesa.server");
        const cfg = mpesaConfig();
        const token = new URL(request.url).searchParams.get("token");
        if (!cfg || !token || token !== cfg.token) return new Response("Unauthorized", { status: 401 });
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ ResultCode: 1, ResultDesc: "Bad payload" }, { status: 400 });
        const cb = parsed.data.Body.stkCallback;
        const receipt = cb.CallbackMetadata?.Item.find((i) => i.Name === "MpesaReceiptNumber")?.Value;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.from("transfers").update({
          status: cb.ResultCode === 0 ? "success" : "failed",
          status_message: cb.ResultCode === 0 ? "Payment received." : failureMessage(cb.ResultCode, cb.ResultDesc ?? ""),
          mpesa_receipt: typeof receipt === "string" ? receipt : null,
          updated_at: new Date().toISOString(),
        }).eq("checkout_request_id", cb.CheckoutRequestID).eq("status", "pending");
        return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
      },
    },
  },
});
