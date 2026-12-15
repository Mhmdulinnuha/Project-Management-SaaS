use std::time::Duration;

use serde::{Deserialize, Serialize};

use crate::{errors::AppError, models::message::Message};

#[derive(Clone)]
pub struct OllamaService {
    client: reqwest::Client,
    base_url: String,
    default_model: String,
}

#[derive(Debug, Serialize)]
struct OllamaChatRequest<'a> {
    model: &'a str,
    messages: Vec<OllamaChatMessage>,
    stream: bool,
}

#[derive(Debug, Serialize, Deserialize)]
struct OllamaChatMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct OllamaChatResponse {
    message: Option<OllamaChatMessage>,
    error: Option<String>,
}

#[derive(Debug, Deserialize)]
struct OllamaTagsResponse {
    models: Vec<OllamaModelRaw>,
}

#[derive(Debug, Deserialize)]
struct OllamaModelRaw {
    name: String,
    size: Option<u64>,
    modified_at: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct OllamaModelInfo {
    pub name: String,
    pub size: Option<u64>,
    pub modified_at: Option<String>,
}

impl OllamaService {
    pub fn new(base_url: String, default_model: String, timeout_seconds: u64) -> Self {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(timeout_seconds))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());

        Self {
            client,
            base_url,
            default_model,
        }
    }

    pub async fn chat(
        &self,
        model: &str,
        system_prompt: &str,
        history: &[Message],
    ) -> Result<String, AppError> {
        let target_model = if model.trim().is_empty() {
            self.default_model.as_str()
        } else {
            model.trim()
        };

        let mut messages = Vec::with_capacity(history.len() + 1);
        if !system_prompt.trim().is_empty() {
            messages.push(OllamaChatMessage {
                role: "system".to_string(),
                content: system_prompt.trim().to_string(),
            });
        }

        for msg in history {
            messages.push(OllamaChatMessage {
                role: msg.role.clone(),
                content: msg.content.clone(),
            });
        }

        let endpoint = format!("{}/api/chat", self.base_url);
        let payload = OllamaChatRequest {
            model: target_model,
            messages,
            stream: false,
        };

        let response = self
            .client
            .post(&endpoint)
            .json(&payload)
            .send()
            .await
            .map_err(|err| {
                if err.is_timeout() {
                    AppError::AiProviderTimeout(
                        "Permintaan ke Ollama melebihi batas waktu (timeout).".to_string(),
                    )
                } else {
                    AppError::AiProviderError(format!(
                        "Gagal terhubung ke Ollama di {}: {err}",
                        self.base_url
                    ))
                }
            })?;

        let status = response.status();
        if !status.is_success() {
            let body_text = response.text().await.unwrap_or_default();
            return Err(AppError::AiProviderError(format!(
                "Ollama mengembalikan status {status}: {body_text}"
            )));
        }

        let parsed: OllamaChatResponse = response.json().await.map_err(|err| {
            AppError::AiProviderError(format!("Respons JSON Ollama tidak valid: {err}"))
        })?;

        if let Some(err_msg) = parsed.error {
            return Err(AppError::AiProviderError(format!("Ollama error: {err_msg}")));
        }

        let content = parsed
            .message
            .map(|m| m.content)
            .filter(|c| !c.trim().is_empty())
            .ok_or_else(|| {
                AppError::AiProviderError("Ollama tidak mengembalikan isi pesan.".to_string())
            })?;

        Ok(content)
    }

    pub async fn list_models(&self) -> Result<Vec<OllamaModelInfo>, AppError> {
        let endpoint = format!("{}/api/tags", self.base_url);
        let response = self
            .client
            .get(&endpoint)
            .timeout(Duration::from_secs(5))
            .send()
            .await
            .map_err(|err| {
                AppError::AiProviderError(format!(
                    "Tidak dapat mengambil daftar model dari Ollama ({}): {err}",
                    self.base_url
                ))
            })?;

        if !response.status().is_success() {
            return Err(AppError::AiProviderError(format!(
                "Ollama /api/tags mengembalikan status {}",
                response.status()
            )));
        }

        let parsed: OllamaTagsResponse = response.json().await.map_err(|err| {
            AppError::AiProviderError(format!("Format daftar model Ollama tidak valid: {err}"))
        })?;

        Ok(parsed
            .models
            .into_iter()
            .map(|m| OllamaModelInfo {
                name: m.name,
                size: m.size,
                modified_at: m.modified_at,
            })
            .collect())
    }

    pub async fn is_reachable(&self) -> bool {
        let endpoint = format!("{}/api/tags", self.base_url);
        match self
            .client
            .get(&endpoint)
            .timeout(Duration::from_secs(2))
            .send()
            .await
        {
            Ok(resp) => resp.status().is_success(),
            Err(_) => false,
        }
    }
}
