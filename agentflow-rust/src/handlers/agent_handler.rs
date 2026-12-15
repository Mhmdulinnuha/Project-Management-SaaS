use axum::{
    extract::{Path, State},
    http::StatusCode,
    Extension, Json,
};
use uuid::Uuid;

use crate::{
    errors::AppError,
    middleware::auth::AuthUser,
    models::agent::{
        Agent, CreateAgentRequest, Profile, UpdateAgentRequest, UpdateProfileRequest,
    },
    repositories::agent_repository::AgentRepository,
    services::ai_service::OllamaModelInfo,
    state::AppState,
};

pub async fn get_profile(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
) -> Result<Json<Profile>, AppError> {
    let profile = AgentRepository::get_profile(&state.db, user.id).await?;
    Ok(Json(profile))
}

pub async fn update_profile(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Json(payload): Json<UpdateProfileRequest>,
) -> Result<Json<Profile>, AppError> {
    if payload.full_name.trim().is_empty() {
        return Err(AppError::BadRequest("Nama lengkap tidak boleh kosong.".to_string()));
    }

    let profile = AgentRepository::update_profile(&state.db, user.id, &payload.full_name).await?;
    Ok(Json(profile))
}

pub async fn list_agents(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
) -> Result<Json<Vec<Agent>>, AppError> {
    let agents = AgentRepository::list_by_user(&state.db, user.id).await?;
    Ok(Json(agents))
}

pub async fn get_agent(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Path(id): Path<Uuid>,
) -> Result<Json<Agent>, AppError> {
    let agent = AgentRepository::find_by_id_and_user(&state.db, id, user.id).await?;
    Ok(Json(agent))
}

pub async fn create_agent(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Json(payload): Json<CreateAgentRequest>,
) -> Result<(StatusCode, Json<Agent>), AppError> {
    if payload.name.trim().is_empty() {
        return Err(AppError::BadRequest("Nama agent wajib diisi.".to_string()));
    }
    if payload.system_prompt.trim().is_empty() {
        return Err(AppError::BadRequest("System prompt wajib diisi.".to_string()));
    }
    if payload.model.trim().is_empty() {
        return Err(AppError::BadRequest("Model AI wajib dipilih.".to_string()));
    }

    let agent = AgentRepository::create(&state.db, user.id, payload).await?;
    Ok((StatusCode::CREATED, Json(agent)))
}

pub async fn update_agent(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateAgentRequest>,
) -> Result<Json<Agent>, AppError> {
    if let Some(ref name) = payload.name {
        if name.trim().is_empty() {
            return Err(AppError::BadRequest("Nama agent tidak boleh kosong.".to_string()));
        }
    }
    if let Some(ref prompt) = payload.system_prompt {
        if prompt.trim().is_empty() {
            return Err(AppError::BadRequest("System prompt tidak boleh kosong.".to_string()));
        }
    }
    if let Some(ref model) = payload.model {
        if model.trim().is_empty() {
            return Err(AppError::BadRequest("Model AI tidak boleh kosong.".to_string()));
        }
    }

    let agent = AgentRepository::update(&state.db, id, user.id, payload).await?;
    Ok(Json(agent))
}

pub async fn delete_agent(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    AgentRepository::delete(&state.db, id, user.id).await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn list_ollama_models(
    State(state): State<AppState>,
) -> Result<Json<Vec<OllamaModelInfo>>, AppError> {
    match state.ai_service.list_models().await {
        Ok(models) => Ok(Json(models)),
        Err(err) => {
            tracing::warn!(error = %err, "Gagal mengambil model dari Ollama, mengembalikan list kosong");
            Ok(Json(vec![OllamaModelInfo {
                name: state.config.ollama_default_model.clone(),
                size: None,
                modified_at: None,
            }]))
        }
    }
}
