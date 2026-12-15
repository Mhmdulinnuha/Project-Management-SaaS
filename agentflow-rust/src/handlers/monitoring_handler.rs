use axum::{
    extract::{Query, State},
    Extension, Json,
};
use serde::Deserialize;

use crate::{
    errors::AppError,
    middleware::auth::AuthUser,
    models::monitoring::MonitoringSummary,
    repositories::monitoring_repository::MonitoringRepository,
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct MonitoringQuery {
    pub limit: Option<i64>,
}

pub async fn get_monitoring(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
    Query(query): Query<MonitoringQuery>,
) -> Result<Json<MonitoringSummary>, AppError> {
    let limit = query.limit.unwrap_or(30).clamp(1, 100);
    let summary = MonitoringRepository::get_monitoring_summary(&state.db, user.id, limit).await?;
    Ok(Json(summary))
}
