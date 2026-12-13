CREATE TABLE public.watches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('price', 'news')),
  title text NOT NULL,
  query text NOT NULL,
  target_price numeric(12, 2),
  currency text NOT NULL DEFAULT 'USD',
  notify_push boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  next_check_at timestamptz NOT NULL DEFAULT now(),
  last_checked_at timestamptz,
  last_fingerprint text,
  last_summary text,
  last_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_error text,
  lease_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT watches_price_target_positive CHECK (target_price IS NULL OR target_price > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.watches TO authenticated;
GRANT ALL ON public.watches TO service_role;
ALTER TABLE public.watches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own watches" ON public.watches FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX watches_due_idx ON public.watches (active, next_check_at);
CREATE INDEX watches_user_created_idx ON public.watches (user_id, created_at DESC);

CREATE TABLE public.watch_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  watch_id uuid NOT NULL REFERENCES public.watches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  push_sent_at timestamptz,
  delivery_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.watch_alerts TO authenticated;
GRANT ALL ON public.watch_alerts TO service_role;
ALTER TABLE public.watch_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own watch alerts" ON public.watch_alerts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX watch_alerts_user_created_idx ON public.watch_alerts (user_id, created_at DESC);
CREATE INDEX watch_alerts_watch_created_idx ON public.watch_alerts (watch_id, created_at DESC);