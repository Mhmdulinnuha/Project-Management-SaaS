use std::env;

#[derive(Clone, Debug)]
pub struct AppConfig {
    pub server_host: String,
    pub server_port: u16,
    pub cors_allowed_origins: Vec<String>,
    pub database_url: String,
    pub supabase_url: String,
    pub supabase_jwt_secret: Option<String>,
    pub supabase_jwt_audience: Option<String>,
    pub ollama_base_url: String,
    pub ollama_default_model: String,
    pub ollama_timeout_seconds: u64,
}

impl AppConfig {
    pub fn from_env() -> Result<Self, String> {
        let server_host = env::var("SERVER_HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
        let server_port = env::var("SERVER_PORT")
            .unwrap_or_else(|_| "8080".to_string())
            .parse::<u16>()
            .map_err(|e| format!("SERVER_PORT tidak valid: {e}"))?;

        let cors_allowed_origins = env::var("CORS_ALLOWED_ORIGINS")
            .unwrap_or_else(|_| "http://localhost:3000".to_string())
            .split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();

        let database_url =
            env::var("DATABASE_URL").map_err(|_| "DATABASE_URL wajib diisi di .env".to_string())?;

        let supabase_url = env::var("SUPABASE_URL")
            .map_err(|_| "SUPABASE_URL wajib diisi di .env".to_string())?
            .trim_end_matches('/')
            .to_string();

        let supabase_jwt_secret = env::var("SUPABASE_JWT_SECRET")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let supabase_jwt_audience = env::var("SUPABASE_JWT_AUDIENCE")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let ollama_base_url = env::var("OLLAMA_BASE_URL")
            .unwrap_or_else(|_| "http://127.0.0.1:11434".to_string())
            .trim_end_matches('/')
            .to_string();

        let ollama_default_model =
            env::var("OLLAMA_DEFAULT_MODEL").unwrap_or_else(|_| "llama3.2".to_string());

        let ollama_timeout_seconds = env::var("OLLAMA_TIMEOUT_SECONDS")
            .unwrap_or_else(|_| "120".to_string())
            .parse::<u64>()
            .map_err(|e| format!("OLLAMA_TIMEOUT_SECONDS tidak valid: {e}"))?;

        Ok(Self {
            server_host,
            server_port,
            cors_allowed_origins,
            database_url,
            supabase_url,
            supabase_jwt_secret,
            supabase_jwt_audience,
            ollama_base_url,
            ollama_default_model,
            ollama_timeout_seconds,
        })
    }

    pub fn supabase_issuer(&self) -> String {
        format!("{}/auth/v1", self.supabase_url)
    }

    pub fn supabase_jwks_url(&self) -> String {
        format!("{}/auth/v1/.well-known/jwks.json", self.supabase_url)
    }
}
