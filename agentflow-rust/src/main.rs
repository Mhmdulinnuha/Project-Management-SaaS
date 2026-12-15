mod config;
mod errors;
mod handlers;
mod middleware;
mod models;
mod repositories;
mod routes;
mod services;
mod state;

use std::{net::SocketAddr, sync::Arc, time::Duration};

use axum::http::{
    header::{ACCEPT, AUTHORIZATION, CONTENT_TYPE},
    HeaderValue, Method,
};
use sqlx::{
    postgres::{PgConnectOptions, PgPoolOptions},
    ConnectOptions, Connection,
};
use std::str::FromStr;
use tokio::sync::RwLock;
use tower_http::{cors::CorsLayer, trace::TraceLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{
    config::AppConfig, services::ai_service::OllamaService, state::AppState,
};

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();

    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "agentflow_rust=debug,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = match AppConfig::from_env() {
        Ok(cfg) => Arc::new(cfg),
        Err(err) => {
            tracing::error!("Konfigurasi environment tidak valid: {err}");
            std::process::exit(1);
        }
    };

    tracing::info!("Menghubungkan ke Supabase PostgreSQL...");
    let mut connect_options = PgConnectOptions::from_str(&config.database_url)
        .unwrap_or_else(|err| {
            tracing::error!("Format DATABASE_URL tidak valid: {err}");
            std::process::exit(1);
        });

    // Supavisor Transaction Pooler (port 6543) memutus sesi antar Sync sehingga Parse & Bind SQLx bisa berpindah koneksi
    if config.database_url.contains(":6543") {
        tracing::warn!(
            "DATABASE_URL menggunakan port 6543 (Transaction Pooler). SQLx membutuhkan Session Pooler (port 5432) atau Direct Connection agar prepared statement Parse & Bind tetap berada di koneksi yang sama."
        );
        connect_options = connect_options.statement_cache_capacity(0);
    }

    // Uji koneksi langsung terlebih dahulu agar error asli (TLS/Auth/Supavisor) terlihat jelas
    match tokio::time::timeout(Duration::from_secs(25), connect_options.connect()).await {
        Ok(Ok(conn)) => {
            let _ = conn.close().await;
        }
        Ok(Err(err)) => {
            tracing::error!("Gagal terhubung ke database PostgreSQL Supabase: {err}");
            std::process::exit(1);
        }
        Err(_) => {
            tracing::error!(
                "Koneksi ke PostgreSQL Supabase timeout (>25 detik). Periksa koneksi internet atau status project Supabase."
            );
            std::process::exit(1);
        }
    }

    let db = match PgPoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(30))
        .connect_with(connect_options)
        .await
    {
        Ok(pool) => pool,
        Err(err) => {
            tracing::error!("Gagal membuat pool koneksi PostgreSQL Supabase: {err}");
            std::process::exit(1);
        }
    };

    if let Err(err) = sqlx::migrate!("./migrations").run(&db).await {
        tracing::warn!("Migrasi otomatis melewati/peringatan: {err}");
    }

    let http_client = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .build()
        .expect("Gagal membuat HTTP client");

    let ai_service = Arc::new(OllamaService::new(
        config.ollama_base_url.clone(),
        config.ollama_default_model.clone(),
        config.ollama_timeout_seconds,
    ));

    let state = AppState {
        db,
        config: config.clone(),
        http_client,
        ai_service,
        jwks_cache: Arc::new(RwLock::new(None)),
    };

    let allowed_origins: Vec<HeaderValue> = config
        .cors_allowed_origins
        .iter()
        .filter_map(|origin| origin.parse::<HeaderValue>().ok())
        .collect();

    let cors = CorsLayer::new()
        .allow_origin(allowed_origins)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([AUTHORIZATION, CONTENT_TYPE, ACCEPT]);

    let app = routes::create_router(state)
        .layer(cors)
        .layer(TraceLayer::new_for_http());

    let addr: SocketAddr = format!("{}:{}", config.server_host, config.server_port)
        .parse()
        .expect("Alamat server host:port tidak valid");

    tracing::info!("AgentFlow Rust API berjalan di http://{addr}");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Gagal bind port server");

    axum::serve(listener, app)
        .await
        .expect("Server Axum berhenti dengan error");
}
