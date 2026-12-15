pub mod agents;
pub mod conversations;
pub mod health;
pub mod monitoring;

use axum::{middleware, Router};

use crate::{
    middleware::{auth::auth_middleware, request_logger::request_logger_middleware},
    state::AppState,
};

pub fn create_router(state: AppState) -> Router {
    let protected_routes = Router::new()
        .merge(agents::router())
        .merge(conversations::router())
        .merge(monitoring::router())
        .layer(middleware::from_fn_with_state(
            state.clone(),
            request_logger_middleware,
        ))
        .layer(middleware::from_fn_with_state(
            state.clone(),
            auth_middleware,
        ));

    Router::new()
        .merge(health::router())
        .nest("/api/v1", protected_routes)
        .with_state(state)
}
