use std::sync::Arc;

use jsonwebtoken::jwk::JwkSet;
use sqlx::PgPool;
use tokio::sync::RwLock;

use crate::{config::AppConfig, services::ai_service::OllamaService};

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<AppConfig>,
    pub http_client: reqwest::Client,
    pub ai_service: Arc<OllamaService>,
    pub jwks_cache: Arc<RwLock<Option<JwkSet>>>,
}
