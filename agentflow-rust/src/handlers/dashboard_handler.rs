use axum::{extract::State, Extension, Json};

use crate::{
    errors::AppError,
    middleware::auth::AuthUser,
    models::monitoring::DashboardSummary,
    repositories::monitoring_repository::MonitoringRepository,
    state::AppState,
};

pub async fn get_dashboard(
    State(state): State<AppState>,
    Extension(user): Extension<AuthUser>,
) -> Result<Json<DashboardSummary>, AppError> {
    let summary = MonitoringRepository::get_dashboard_summary(&state.db, user.id).await?;
    Ok(Json(summary))
}
