use std::time::Instant;

use axum::{
    extract::{Request, State},
    middleware::Next,
    response::Response,
};

use crate::{
    middleware::auth::AuthUser,
    repositories::monitoring_repository::MonitoringRepository,
    state::AppState,
};

pub async fn request_logger_middleware(
    State(state): State<AppState>,
    request: Request,
    next: Next,
) -> Response {
    let method = request.method().to_string();
    let path = request.uri().path().to_string();
    let user_id = request.extensions().get::<AuthUser>().map(|u| u.id);
    let started = Instant::now();

    let response = next.run(request).await;
    let status_code = response.status().as_u16() as i16;
    let duration_ms = started.elapsed().as_millis() as i64;

    if let Some(uid) = user_id {
        // Jangan catat polling halaman monitoring sendiri agar log tetap relevan
        if !path.starts_with("/api/v1/monitoring") {
            let db = state.db.clone();
            tokio::spawn(async move {
                if let Err(err) =
                    MonitoringRepository::record_log(&db, uid, &method, &path, status_code, duration_ms)
                        .await
                {
                    tracing::debug!(error = %err, "Gagal menyimpan log aktivitas API");
                }
            });
        }
    }

    response
}
