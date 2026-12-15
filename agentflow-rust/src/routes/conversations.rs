use axum::{
    routing::{get, post},
    Router,
};

use crate::{handlers::conversation_handler, state::AppState};

pub fn router() -> Router<AppState> {
    Router::new()
        .route(
            "/conversations",
            get(conversation_handler::list_conversations)
                .post(conversation_handler::create_conversation),
        )
        .route(
            "/conversations/:id",
            get(conversation_handler::get_conversation)
                .delete(conversation_handler::delete_conversation),
        )
        .route(
            "/conversations/:id/messages",
            post(conversation_handler::send_message),
        )
}
