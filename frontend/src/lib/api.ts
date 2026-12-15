import { getSupabaseClient } from "@/lib/supabase";
import type {
  Agent,
  Conversation,
  ConversationDetailResponse,
  ConversationSummary,
  CreateAgentPayload,
  DashboardSummary,
  HealthResponse,
  MonitoringSummary,
  OllamaModelInfo,
  Profile,
  SendMessageResponse,
  UpdateAgentPayload,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8080";

async function getAccessToken(): Promise<string> {
  const supabase = getSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Sesi login tidak ditemukan. Silakan login terlebih dahulu.");
  }

  return session.access_token;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (requireAuth) {
    const token = await getAccessToken();
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data?.message || `Request gagal dengan status ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

export const agentFlowApi = {
  getHealth: () => apiRequest<HealthResponse>("/health", {}, false),

  getProfile: () => apiRequest<Profile>("/api/v1/profile"),
  updateProfile: (full_name: string) =>
    apiRequest<Profile>("/api/v1/profile", {
      method: "PUT",
      body: JSON.stringify({ full_name }),
    }),

  getDashboard: () => apiRequest<DashboardSummary>("/api/v1/dashboard"),

  listAgents: () => apiRequest<Agent[]>("/api/v1/agents"),
  getAgent: (id: string) => apiRequest<Agent>(`/api/v1/agents/${id}`),
  createAgent: (payload: CreateAgentPayload) =>
    apiRequest<Agent>("/api/v1/agents", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAgent: (id: string, payload: UpdateAgentPayload) =>
    apiRequest<Agent>(`/api/v1/agents/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteAgent: (id: string) =>
    apiRequest<void>(`/api/v1/agents/${id}`, {
      method: "DELETE",
    }),

  listOllamaModels: () => apiRequest<OllamaModelInfo[]>("/api/v1/ollama/models"),

  listConversations: (agentId?: string) => {
    const qs = agentId ? `?agent_id=${encodeURIComponent(agentId)}` : "";
    return apiRequest<ConversationSummary[]>(`/api/v1/conversations${qs}`);
  },
  createConversation: (agent_id: string, title?: string) =>
    apiRequest<Conversation>("/api/v1/conversations", {
      method: "POST",
      body: JSON.stringify({ agent_id, title }),
    }),
  getConversation: (id: string) =>
    apiRequest<ConversationDetailResponse>(`/api/v1/conversations/${id}`),
  deleteConversation: (id: string) =>
    apiRequest<void>(`/api/v1/conversations/${id}`, {
      method: "DELETE",
    }),
  sendMessage: (conversationId: string, content: string) =>
    apiRequest<SendMessageResponse>(
      `/api/v1/conversations/${conversationId}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ content }),
      }
    ),

  getMonitoring: (limit = 30) =>
    apiRequest<MonitoringSummary>(`/api/v1/monitoring?limit=${limit}`),
};
