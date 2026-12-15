use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Extension, Json,
};
use serde::Deserialize;
use uuid::Uuid;

use crate::{
    errors::AppError,
    middleware::auth::AuthUser,
    models::{
        conversation::{
            Conversation, ConversationDetailResponse, ConversationSummary,
            CreateConversationRequest,
        },
        message::{SendMessageRequest, SendMessageResponse},
    },
    repositories::{
        agent_repository::AgentRepository, conversation_repository::ConversationRepository,
    },
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct ListConversationsQuery {
    pub agent_id: Option<Uuid>,
}

pub async fn list_conversations(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Query(query): Query<ListConversationsQuery>,
) -> Result<Json<Vec<ConversationSummary>>, AppError> {
    let conversations =
        ConversationRepository::list_by_user(&state.db, user.id, query.agent_id).await?;
    Ok(Json(conversations))
}

pub async fn create_conversation(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Json(payload): Json<CreateConversationRequest>,
) -> Result<(StatusCode, Json<Conversation>), AppError> {
    // Pastikan agent yang dipilih benar-benar dimiliki pengguna
    let agent = AgentRepository::find_by_id_and_user(&state.db, payload.agent_id, user.id).await?;

    let title = payload
        .title
        .as_deref()
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .map(ToString::to_string)
        .unwrap_or_else(|| format!("Chat dengan {}", agent.name));

    let conversation =
        ConversationRepository::create(&state.db, user.id, agent.id, &title).await?;
    Ok((StatusCode::CREATED, Json(conversation)))
}

pub async fn get_conversation(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Path(id): Path<Uuid>,
) -> Result<Json<ConversationDetailResponse>, AppError> {
    let conversation =
        ConversationRepository::find_by_id_and_user(&state.db, id, user.id).await?;
    let agent =
        AgentRepository::find_by_id_and_user(&state.db, conversation.agent_id, user.id).await?;
    let messages = ConversationRepository::list_messages(&state.db, conversation.id).await?;

    Ok(Json(ConversationDetailResponse {
        conversation,
        agent_name: agent.name,
        agent_model: agent.model,
        messages,
    }))
}

pub async fn delete_conversation(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    ConversationRepository::delete(&state.db, id, user.id).await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn send_message(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Path(conversation_id): Path<Uuid>,
    Json(payload): Json<SendMessageRequest>,
) -> Result<Json<SendMessageResponse>, AppError> {
    let content = payload.content.trim();
    if content.is_empty() {
        return Err(AppError::BadRequest("Pesan tidak boleh kosong.".to_string()));
    }

    // Verifikasi kepemilikan percakapan & agent
    let conversation =
        ConversationRepository::find_by_id_and_user(&state.db, conversation_id, user.id).await?;
    let agent =
        AgentRepository::find_by_id_and_user(&state.db, conversation.agent_id, user.id).await?;

    // Simpan pesan pengguna
    let user_message =
        ConversationRepository::create_message(&state.db, conversation.id, "user", content).await?;

    // Ambil riwayat pesan untuk konteks percakapan
    let history = ConversationRepository::list_messages(&state.db, conversation.id).await?;

    // Kirim ke Ollama AI Provider
    let ai_reply = state
        .ai_service
        .chat(&agent.model, &agent.system_prompt, &history)
        .await?;

    // Simpan balasan AI
    let assistant_message =
        ConversationRepository::create_message(&state.db, conversation.id, "assistant", &ai_reply)
            .await?;

    Ok(Json(SendMessageResponse {
        user_message,
        assistant_message,
    }))
}
