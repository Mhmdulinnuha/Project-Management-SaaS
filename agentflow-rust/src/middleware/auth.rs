use axum::{
    extract::{Request, State},
    http::header::AUTHORIZATION,
    middleware::Next,
    response::Response,
};
use jsonwebtoken::{decode, decode_header, jwk::JwkSet, Algorithm, DecodingKey, Validation};
use serde::Deserialize;
use uuid::Uuid;

use crate::{
    errors::AppError, repositories::agent_repository::AgentRepository, state::AppState,
};

#[derive(Clone, Debug)]
#[allow(dead_code)]
pub struct AuthUser {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
}

#[derive(Debug, Deserialize)]
struct SupabaseClaims {
    sub: String,
    email: Option<String>,
    user_metadata: Option<UserMetadata>,
}

#[derive(Debug, Deserialize)]
struct UserMetadata {
    full_name: Option<String>,
}

pub async fn auth_middleware(
    State(state): State<AppState>,
    mut request: Request,
    next: Next,
) -> Result<Response, AppError> {
    let auth_header = request
        .headers()
        .get(AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
        .ok_or_else(|| AppError::Unauthorized("Header Authorization tidak ditemukan.".to_string()))?;

    let token = auth_header
        .strip_prefix("Bearer ")
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .ok_or_else(|| {
            AppError::Unauthorized("Format token harus 'Bearer <access_token>'.".to_string())
        })?;

    let claims = verify_supabase_jwt(&state, token).await?;
    let user_id = Uuid::parse_str(&claims.sub)
        .map_err(|_| AppError::Unauthorized("Claim 'sub' pada JWT tidak valid.".to_string()))?;

    let email = claims.email.unwrap_or_default();
    let full_name = claims
        .user_metadata
        .and_then(|m| m.full_name)
        .unwrap_or_default();

    // Pastikan profil pengguna selalu tersedia di public.profiles
    if let Err(err) = AgentRepository::ensure_profile(&state.db, user_id, &email, &full_name).await {
        tracing::warn!(user_id = %user_id, error = %err, "Gagal sinkronisasi profile otomatis");
    }

    request.extensions_mut().insert(AuthUser {
        id: user_id,
        email,
        full_name,
    });

    Ok(next.run(request).await)
}

async fn verify_supabase_jwt(state: &AppState, token: &str) -> Result<SupabaseClaims, AppError> {
    let header = decode_header(token)
        .map_err(|e| AppError::Unauthorized(format!("Header JWT tidak valid: {e}")))?;

    let mut validation = Validation::new(header.alg);
    validation.validate_exp = true;
    validation.set_issuer(&[state.config.supabase_issuer()]);

    if let Some(audience) = &state.config.supabase_jwt_audience {
        validation.set_audience(&[audience]);
    } else {
        validation.validate_aud = false;
    }

    let decoding_key = match header.alg {
        Algorithm::HS256 | Algorithm::HS384 | Algorithm::HS512 => {
            let secret = state
                .config
                .supabase_jwt_secret
                .as_deref()
                .ok_or_else(|| {
                    AppError::Unauthorized(
                        "Token memakai HS256 tetapi SUPABASE_JWT_SECRET belum dikonfigurasi."
                            .to_string(),
                    )
                })?;
            DecodingKey::from_secret(secret.as_bytes())
        }
        Algorithm::RS256
        | Algorithm::RS384
        | Algorithm::RS512
        | Algorithm::ES256
        | Algorithm::ES384 => {
            let kid = header.kid.as_deref().ok_or_else(|| {
                AppError::Unauthorized("JWT asimetris harus memiliki 'kid' di header.".to_string())
            })?;
            decoding_key_from_jwks(state, kid).await?
        }
        other => {
            return Err(AppError::Unauthorized(format!(
                "Algoritma JWT '{other:?}' tidak didukung."
            )));
        }
    };

    let token_data = decode::<SupabaseClaims>(token, &decoding_key, &validation)
        .map_err(|e| AppError::Unauthorized(format!("Token JWT tidak valid atau kedaluwarsa: {e}")))?;

    Ok(token_data.claims)
}

async fn decoding_key_from_jwks(state: &AppState, kid: &str) -> Result<DecodingKey, AppError> {
    if let Some(cached) = state.jwks_cache.read().await.as_ref() {
        if let Some(jwk) = cached.find(kid) {
            return DecodingKey::from_jwk(jwk).map_err(|e| {
                AppError::Unauthorized(format!("Gagal memuat kunci JWK untuk verifikasi: {e}"))
            });
        }
    }

    // Refresh JWKS jika belum ada di cache atau kid baru (rotasi kunci Supabase)
    let jwks_url = state.config.supabase_jwks_url();
    let jwks = state
        .http_client
        .get(&jwks_url)
        .send()
        .await
        .map_err(|e| {
            AppError::Unauthorized(format!("Gagal mengambil JWKS dari Supabase: {e}"))
        })?
        .error_for_status()
        .map_err(|e| {
            AppError::Unauthorized(format!("Endpoint JWKS Supabase mengembalikan error: {e}"))
        })?
        .json::<JwkSet>()
        .await
        .map_err(|e| AppError::Unauthorized(format!("Format JWKS Supabase tidak valid: {e}")))?;

    let jwk = jwks.find(kid).cloned().ok_or_else(|| {
        AppError::Unauthorized(format!("Kunci publik dengan kid '{kid}' tidak ditemukan."))
    })?;

    *state.jwks_cache.write().await = Some(jwks);

    DecodingKey::from_jwk(&jwk).map_err(|e| {
        AppError::Unauthorized(format!("Gagal membuat DecodingKey dari JWK: {e}"))
    })
}
