use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    errors::AppError,
    models::{
        conversation::{Conversation, ConversationSummary},
        message::Message,
    },
};

pub struct ConversationRepository;

impl ConversationRepository {
    pub async fn list_by_user(
        pool: &PgPool,
        user_id: Uuid,
        agent_id: Option<Uuid>,
    ) -> Result<Vec<ConversationSummary>, AppError> {
        let rows = sqlx::query_as::<_, ConversationSummary>(
            r#"
            SELECT
                c.id,
                c.agent_id,
                a.name AS agent_name,
                a.model AS agent_model,
                c.user_id,
                c.title,
                c.created_at,
                COUNT(m.id) AS message_count
            FROM public.conversations c
            INNER JOIN public.agents a ON a.id = c.agent_id
            LEFT JOIN public.messages m ON m.conversation_id = c.id
            WHERE c.user_id = $1
              AND ($2::uuid IS NULL OR c.agent_id = $2)
            GROUP BY c.id, a.name, a.model
            ORDER BY c.created_at DESC
            "#,
        )
        .bind(user_id)
        .bind(agent_id)
        .persistent(false)
        .fetch_all(pool)
        .await?;

        Ok(rows)
    }

    pub async fn find_by_id_and_user(
        pool: &PgPool,
        conversation_id: Uuid,
        user_id: Uuid,
    ) -> Result<Conversation, AppError> {
        sqlx::query_as::<_, Conversation>(
            r#"
            SELECT id, agent_id, user_id, title, created_at
            FROM public.conversations
            WHERE id = $1 AND user_id = $2
            "#,
        )
        .bind(conversation_id)
        .bind(user_id)
        .persistent(false)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| {
            AppError::NotFound("Percakapan tidak ditemukan atau bukan milik Anda.".to_string())
        })
    }

    pub async fn create(
        pool: &PgPool,
        user_id: Uuid,
        agent_id: Uuid,
        title: &str,
    ) -> Result<Conversation, AppError> {
        let conversation = sqlx::query_as::<_, Conversation>(
            r#"
            INSERT INTO public.conversations (agent_id, user_id, title)
            VALUES ($1, $2, $3)
            RETURNING id, agent_id, user_id, title, created_at
            "#,
        )
        .bind(agent_id)
        .bind(user_id)
        .bind(title.trim())
        .persistent(false)
        .fetch_one(pool)
        .await?;

        Ok(conversation)
    }

    pub async fn delete(
        pool: &PgPool,
        conversation_id: Uuid,
        user_id: Uuid,
    ) -> Result<(), AppError> {
        let result = sqlx::query(
            r#"
            DELETE FROM public.conversations
            WHERE id = $1 AND user_id = $2
            "#,
        )
        .bind(conversation_id)
        .bind(user_id)
        .persistent(false)
        .execute(pool)
        .await?;

        if result.rows_affected() == 0 {
            return Err(AppError::NotFound(
                "Percakapan tidak ditemukan atau bukan milik Anda.".to_string(),
            ));
        }

        Ok(())
    }

    pub async fn list_messages(
        pool: &PgPool,
        conversation_id: Uuid,
    ) -> Result<Vec<Message>, AppError> {
        let messages = sqlx::query_as::<_, Message>(
            r#"
            SELECT id, conversation_id, role, content, created_at
            FROM public.messages
            WHERE conversation_id = $1
            ORDER BY created_at ASC
            "#,
        )
        .bind(conversation_id)
        .persistent(false)
        .fetch_all(pool)
        .await?;

        Ok(messages)
    }

    pub async fn create_message(
        pool: &PgPool,
        conversation_id: Uuid,
        role: &str,
        content: &str,
    ) -> Result<Message, AppError> {
        let message = sqlx::query_as::<_, Message>(
            r#"
            INSERT INTO public.messages (conversation_id, role, content)
            VALUES ($1, $2, $3)
            RETURNING id, conversation_id, role, content, created_at
            "#,
        )
        .bind(conversation_id)
        .bind(role)
        .bind(content)
        .persistent(false)
        .fetch_one(pool)
        .await?;

        Ok(message)
    }
}
