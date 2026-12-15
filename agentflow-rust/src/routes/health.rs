use axum::{extract::State, routing::get, Json, Router};
use serde::Serialize;

use crate::state::AppState;

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    service: &'static str,
    database: &'static str,
    ollama: &'static str,
}

pub fn router() -> Router<AppState> {
    Router::new().route("/health", get(health_check))
}

async fn health_check(State(state): State<AppState>) -> Json<HealthResponse> {
    let db_ok = sqlx::query("SELECT 1")
        .persistent(false)
        .execute(&state.db)
        .await
        .is_ok();
    let ollama_ok = state.ai_service.is_reachable().await;

    Json(HealthResponse {
        status: if db_ok { "ok" } else { "degraded" },
        service: "agentflow-rust",
        database: if db_ok { "connected" } else { "disconnected" },
        ollama: if ollama_ok { "reachable" } else { "unreachable" },
    })
}
