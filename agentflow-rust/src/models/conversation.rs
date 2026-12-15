use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

use super::message::Message;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Conversation {
    pub id: Uuid,
    pub agent_id: Uuid,
    pub user_id: Uuid,
    pub title: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct ConversationSummary {
    pub id: Uuid,
    pub agent_id: Uuid,
    pub agent_name: String,
    pub agent_model: String,
    pub user_id: Uuid,
    pub title: String,
    pub created_at: DateTime<Utc>,
    pub message_count: i64,
}

#[derive(Debug, Deserialize)]
pub struct CreateConversationRequest {
    pub agent_id: Uuid,
    pub title: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ConversationDetailResponse {
    pub conversation: Conversation,
    pub agent_name: String,
    pub agent_model: String,
    pub messages: Vec<Message>,
}
