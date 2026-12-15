-- AgentFlow Rust: Tabel API Monitoring & RLS

CREATE TABLE IF NOT EXISTS public.api_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    status_code SMALLINT NOT NULL,
    duration_ms BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_logs_user_created ON public.api_logs(user_id, created_at DESC);

ALTER TABLE public.api_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own api logs" ON public.api_logs;
CREATE POLICY "Users can view own api logs"
    ON public.api_logs FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own api logs" ON public.api_logs;
CREATE POLICY "Users can insert own api logs"
    ON public.api_logs FOR INSERT
    WITH CHECK (auth.uid() = user_id);
