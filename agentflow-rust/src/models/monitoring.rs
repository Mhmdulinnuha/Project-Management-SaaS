use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct ApiLog {
    pub id: Uuid,
    pub user_id: Uuid,
    pub method: String,
    pub path: String,
    pub status_code: i16,
    pub duration_ms: i64,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct MonitoringSummary {
    pub total_requests: i64,
    pub success_requests: i64,
    pub error_requests: i64,
    pub avg_duration_ms: f64,
    pub recent_logs: Vec<ApiLog>,
}

#[derive(Debug, Serialize)]
pub struct DashboardSummary {
    pub total_agents: i64,
    pub total_conversations: i64,
    pub total_messages: i64,
    pub recent_agents: Vec<super::agent::Agent>,
    pub recent_conversations: Vec<super::conversation::ConversationSummary>,
}
