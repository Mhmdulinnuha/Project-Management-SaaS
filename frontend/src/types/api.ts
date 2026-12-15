export interface Profile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export interface Agent {
  id: string;
  user_id: string;
  name: string;
  description: string;
  system_prompt: string;
  model: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAgentPayload {
  name: string;
  description: string;
  system_prompt: string;
  model: string;
}

export interface UpdateAgentPayload {
  name?: string;
  description?: string;
  system_prompt?: string;
  model?: string;
}

export interface Conversation {
  id: string;
  agent_id: string;
  user_id: string;
  title: string;
  created_at: string;
}

export interface ConversationSummary {
  id: string;
  agent_id: string;
  agent_name: string;
  agent_model: string;
  user_id: string;
  title: string;
  created_at: string;
  message_count: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
}

export interface ConversationDetailResponse {
  conversation: Conversation;
  agent_name: string;
  agent_model: string;
  messages: Message[];
}

export interface SendMessageResponse {
  user_message: Message;
  assistant_message: Message;
}

export interface DashboardSummary {
  total_agents: number;
  total_conversations: number;
  total_messages: number;
  recent_agents: Agent[];
  recent_conversations: ConversationSummary[];
}

export interface ApiLog {
  id: string;
  user_id: string;
  method: string;
  path: string;
  status_code: number;
  duration_ms: number;
  created_at: string;
}

export interface MonitoringSummary {
  total_requests: number;
  success_requests: number;
  error_requests: number;
  avg_duration_ms: number;
  recent_logs: ApiLog[];
}

export interface HealthResponse {
  status: string;
  service: string;
  database: string;
  ollama: string;
}

export interface OllamaModelInfo {
  name: string;
  size?: number | null;
  modified_at?: string | null;
}
