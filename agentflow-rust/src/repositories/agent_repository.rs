use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    errors::AppError,
    models::agent::{Agent, CreateAgentRequest, Profile, UpdateAgentRequest},
};

pub struct AgentRepository;

impl AgentRepository {
    pub async fn ensure_profile(
        pool: &PgPool,
        user_id: Uuid,
        email: &str,
        full_name: &str,
    ) -> Result<(), AppError> {
        sqlx::query(
            r#"
            INSERT INTO public.profiles (id, full_name, email)
            VALUES ($1, $2, $3)
            ON CONFLICT (id) DO UPDATE
            SET
                email = CASE WHEN EXCLUDED.email <> '' THEN EXCLUDED.email ELSE public.profiles.email END,
                full_name = CASE WHEN EXCLUDED.full_name <> '' AND public.profiles.full_name = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END
            "#,
        )
        .bind(user_id)
        .bind(full_name)
        .bind(email)
        .persistent(false)
        .execute(pool)
        .await?;

        Ok(())
    }

    pub async fn get_profile(pool: &PgPool, user_id: Uuid) -> Result<Profile, AppError> {
        sqlx::query_as::<_, Profile>(
            r#"
            SELECT id, full_name, email, created_at
            FROM public.profiles
            WHERE id = $1
            "#,
        )
        .bind(user_id)
        .persistent(false)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| AppError::NotFound("Profil pengguna tidak ditemukan.".to_string()))
    }

    pub async fn update_profile(
        pool: &PgPool,
        user_id: Uuid,
        full_name: &str,
    ) -> Result<Profile, AppError> {
        sqlx::query_as::<_, Profile>(
            r#"
            UPDATE public.profiles
            SET full_name = $1
            WHERE id = $2
            RETURNING id, full_name, email, created_at
            "#,
        )
        .bind(full_name.trim())
        .bind(user_id)
        .persistent(false)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| AppError::NotFound("Profil pengguna tidak ditemukan.".to_string()))
    }

    pub async fn list_by_user(pool: &PgPool, user_id: Uuid) -> Result<Vec<Agent>, AppError> {
        let agents = sqlx::query_as::<_, Agent>(
            r#"
            SELECT id, user_id, name, description, system_prompt, model, created_at, updated_at
            FROM public.agents
            WHERE user_id = $1
            ORDER BY updated_at DESC, created_at DESC
            "#,
        )
        .bind(user_id)
        .persistent(false)
        .fetch_all(pool)
        .await?;

        Ok(agents)
    }

    pub async fn find_by_id_and_user(
        pool: &PgPool,
        agent_id: Uuid,
        user_id: Uuid,
    ) -> Result<Agent, AppError> {
        sqlx::query_as::<_, Agent>(
            r#"
            SELECT id, user_id, name, description, system_prompt, model, created_at, updated_at
            FROM public.agents
            WHERE id = $1 AND user_id = $2
            "#,
        )
        .bind(agent_id)
        .bind(user_id)
        .persistent(false)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| AppError::NotFound("Agent tidak ditemukan atau bukan milik Anda.".to_string()))
    }

    pub async fn create(
        pool: &PgPool,
        user_id: Uuid,
        payload: CreateAgentRequest,
    ) -> Result<Agent, AppError> {
        let agent = sqlx::query_as::<_, Agent>(
            r#"
            INSERT INTO public.agents (user_id, name, description, system_prompt, model)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, user_id, name, description, system_prompt, model, created_at, updated_at
            "#,
        )
        .bind(user_id)
        .bind(payload.name.trim())
        .bind(payload.description.trim())
        .bind(payload.system_prompt.trim())
        .bind(payload.model.trim())
        .persistent(false)
        .fetch_one(pool)
        .await?;

        Ok(agent)
    }

    pub async fn update(
        pool: &PgPool,
        agent_id: Uuid,
        user_id: Uuid,
        payload: UpdateAgentRequest,
    ) -> Result<Agent, AppError> {
        let existing = Self::find_by_id_and_user(pool, agent_id, user_id).await?;

        let name = payload
            .name
            .map(|v| v.trim().to_string())
            .unwrap_or(existing.name);
        let description = payload
            .description
            .map(|v| v.trim().to_string())
            .unwrap_or(existing.description);
        let system_prompt = payload
            .system_prompt
            .map(|v| v.trim().to_string())
            .unwrap_or(existing.system_prompt);
        let model = payload
            .model
            .map(|v| v.trim().to_string())
            .unwrap_or(existing.model);

        let updated = sqlx::query_as::<_, Agent>(
            r#"
            UPDATE public.agents
            SET name = $1, description = $2, system_prompt = $3, model = $4
            WHERE id = $5 AND user_id = $6
            RETURNING id, user_id, name, description, system_prompt, model, created_at, updated_at
            "#,
        )
        .bind(name)
        .bind(description)
        .bind(system_prompt)
        .bind(model)
        .bind(agent_id)
        .bind(user_id)
        .persistent(false)
        .fetch_one(pool)
        .await?;

        Ok(updated)
    }

    pub async fn delete(pool: &PgPool, agent_id: Uuid, user_id: Uuid) -> Result<(), AppError> {
        let result = sqlx::query(
            r#"
            DELETE FROM public.agents
            WHERE id = $1 AND user_id = $2
            "#,
        )
        .bind(agent_id)
        .bind(user_id)
        .persistent(false)
        .execute(pool)
        .await?;

        if result.rows_affected() == 0 {
            return Err(AppError::NotFound(
                "Agent tidak ditemukan atau bukan milik Anda.".to_string(),
            ));
        }

        Ok(())
    }
}
