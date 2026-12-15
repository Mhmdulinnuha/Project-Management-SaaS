use axum::{routing::get, Router};

use crate::{handlers::agent_handler, state::AppState};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/profile", get(agent_handler::get_profile).put(agent_handler::update_profile))
        .route(
            "/agents",
            get(agent_handler::list_agents).post(agent_handler::create_agent),
        )
        .route(
            "/agents/:id",
            get(agent_handler::get_agent)
                .put(agent_handler::update_agent)
                .delete(agent_handler::delete_agent),
        )
        .route("/ollama/models", get(agent_handler::list_ollama_models))
}
