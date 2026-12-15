use axum::{routing::get, Router};

use crate::{
    handlers::{dashboard_handler, monitoring_handler},
    state::AppState,
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/dashboard", get(dashboard_handler::get_dashboard))
        .route("/monitoring", get(monitoring_handler::get_monitoring))
}
