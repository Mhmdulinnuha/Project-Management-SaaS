use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    errors::AppError,
    models::{
        agent::Agent,
        conversation::ConversationSummary,
        monitoring::{ApiLog, DashboardSummary, MonitoringSummary},
    },
};

pub struct MonitoringRepository;

impl MonitoringRepository {
    pub async fn record_log(
        pool: &PgPool,
        user_id: Uuid,
        method: &str,
        path: &str,
        status_code: i16,
        duration_ms: i64,
    ) -> Result<(), AppError> {
        sqlx::query(
            r#"
            INSERT INTO public.api_logs (user_id, method, path, status_code, duration_ms)
            VALUES ($1, $2, $3, $4, $5)
            "#,
        )
        .bind(user_id)
        .bind(method)
        .bind(path)
        .bind(status_code)
        .bind(duration_ms)
        .persistent(false)
        .execute(pool)
        .await?;

        Ok(())
    }

    pub async fn get_monitoring_summary(
        pool: &PgPool,
        user_id: Uuid,
        limit: i64,
    ) -> Result<MonitoringSummary, AppError> {
        let stats: (i64, i64, i64, f64) = sqlx::query_as(
            r#"
            SELECT
                COUNT(*)::BIGINT AS total_requests,
                COUNT(*) FILTER (WHERE status_code < 400)::BIGINT AS success_requests,
                COUNT(*) FILTER (WHERE status_code >= 400)::BIGINT AS error_requests,
                COALESCE(AVG(duration_ms)::FLOAT8, 0.0) AS avg_duration_ms
            FROM public.api_logs
            WHERE user_id = $1
            "#,
        )
        .bind(user_id)
        .persistent(false)
        .fetch_one(pool)
        .await?;

        let recent_logs = sqlx::query_as::<_, ApiLog>(
            r#"
            SELECT id, user_id, method, path, status_code, duration_ms, created_at
            FROM public.api_logs
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT $2
            "#,
        )
        .bind(user_id)
        .bind(limit)
        .persistent(false)
        .fetch_all(pool)
        .await?;

        Ok(MonitoringSummary {
            total_requests: stats.0,
            success_requests: stats.1,
            error_requests: stats.2,
            avg_duration_ms: (stats.3 * 100.0).round() / 100.0,
            recent_logs,
        })
    }

    pub async fn get_dashboard_summary(
        pool: &PgPool,
        user_id: Uuid,
    ) -> Result<DashboardSummary, AppError> {
        let total_agents: i64 = sqlx::query_scalar(
            "SELECT COUNT(*)::BIGINT FROM public.agents WHERE user_id = $1",
        )
        .bind(user_id)
        .persistent(false)
        .fetch_one(pool)
        .await?;

        let total_conversations: i64 = sqlx::query_scalar(
            "SELECT COUNT(*)::BIGINT FROM public.conversations WHERE user_id = $1",
        )
        .bind(user_id)
        .persistent(false)
        .fetch_one(pool)
        .await?;

        let total_messages: i64 = sqlx::query_scalar(
            r#"
            SELECT COUNT(m.id)::BIGINT
            FROM public.messages m
            INNER JOIN public.conversations c ON c.id = m.conversation_id
            WHERE c.user_id = $1
            "#,
        )
        .bind(user_id)
        .persistent(false)
        .fetch_one(pool)
        .await?;

        let recent_agents = sqlx::query_as::<_, Agent>(
            r#"
            SELECT id, user_id, name, description, system_prompt, model, created_at, updated_at
            FROM public.agents
            WHERE user_id = $1
            ORDER BY updated_at DESC
            LIMIT 5
            "#,
        )
        .bind(user_id)
        .persistent(false)
        .fetch_all(pool)
        .await?;

        let recent_conversations = sqlx::query_as::<_, ConversationSummary>(
            r#"
            SELECT
                c.id,
                c.agent_id,
                a.name AS agent_name,
                a.model AS agent_model,
                c.user_id,
                c.title,
                c.created_at,
                COUNT(m.id) AS message_count
            FROM public.conversations c
            INNER JOIN public.agents a ON a.id = c.agent_id
            LEFT JOIN public.messages m ON m.conversation_id = c.id
            WHERE c.user_id = $1
            GROUP BY c.id, a.name, a.model
            ORDER BY c.created_at DESC
            LIMIT 5
            "#,
        )
        .bind(user_id)
        .persistent(false)
        .fetch_all(pool)
        .await?;

        Ok(DashboardSummary {
            total_agents,
            total_conversations,
            total_messages,
            recent_agents,
            recent_conversations,
        })
    }
}
