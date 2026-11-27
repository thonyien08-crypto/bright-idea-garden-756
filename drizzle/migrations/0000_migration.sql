CREATE TABLE public.transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  sender_phone text NOT NULL,
  receiver_name text NOT NULL,
  receiver_phone text NOT NULL,
  receive_method text NOT NULL,
  amount_kes integer NOT NULL,
  fee_kes integer NOT NULL,
  total_kes integer NOT NULL,
  receives_ssp numeric NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  status_message text,
  checkout_request_id text UNIQUE,
  mpesa_receipt text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.transfers TO service_role;
ALTER TABLE public.transfers ENABLE ROW LEVEL SECURITY;