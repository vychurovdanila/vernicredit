import axios, { type AxiosInstance } from "axios";

// Key under which the JWT access token is stored in localStorage.
const TOKEN_STORAGE_KEY = "vernicredit_token";

// Base URL comes from the Next.js environment variable.
// NEXT_PUBLIC_* is available both on the client and on the server.
const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the Bearer token to every request when it is present.
// The window check prevents failures during server-side rendering.
apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// ---- Shared types ----

export type CreditType = "auto" | "consumer" | "card";

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  consent_pd: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface User {
  id: number;
  email: string;
  full_name?: string | null;
  phone?: string | null;
  is_active?: boolean;
  consent_pd?: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface ApplicationDocument {
  id: number;
  doc_type: string;
  status: string;
  created_at: string;
}

export interface Application {
  id: number;
  credit_type: CreditType;
  bank: string;
  loan_amount: number;
  status: string;
  pre_return_min: number | null;
  pre_return_max: number | null;
  final_percent: number | null;
  total_returned: number | null;
  total_commission: number | null;
  expected_payout_date: string | null;
  created_at: string;
  updated_at: string;
  documents: ApplicationDocument[];
}

export interface CreateApplicationPayload {
  credit_type: CreditType;
  bank: string;
  loan_amount: number;
}

// ---- Token helpers ----

export function saveToken(token: string): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export function getToken(): string | null {
  if (typeof window !== "undefined") {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  }
  return null;
}

export function clearToken(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

// ---- Auth API ----

export async function registerUser(payload: RegisterPayload): Promise<User> {
  const { data } = await apiClient.post<User>("/api/auth/register", payload);
  return data;
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/api/auth/login", payload);
  // Persist the freshly issued token so later requests are authenticated.
  if (data?.access_token) {
    saveToken(data.access_token);
  }
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await apiClient.get<User>("/api/auth/me");
  return data;
}

// Extracts a human-readable message from an API error.
// FastAPI returns validation/auth errors as { detail: string | { msg }[] }.
export function getApiErrorMessage(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response
    ?.data?.detail;
  if (typeof detail === "string" && detail.trim().length > 0) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: unknown };
    if (typeof first?.msg === "string" && first.msg.length > 0) {
      return first.msg;
    }
  }
  return fallback;
}

// ---- Applications API ----

export async function createApplication(
  payload: CreateApplicationPayload,
): Promise<Application> {
  const { data } = await apiClient.post<Application>("/api/applications/", payload);
  return data;
}

export async function getMyApplications(): Promise<Application[]> {
  const { data } = await apiClient.get<Application[]>("/api/applications/my");
  return data;
}

export async function uploadApplicationDocument(
  applicationId: number,
  file: File,
): Promise<ApplicationDocument> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.post<ApplicationDocument>(
    `/api/applications/${applicationId}/documents`,
    formData,
    // Let the browser set the multipart boundary; override the JSON default.
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data;
}

export { TOKEN_STORAGE_KEY, baseURL };
export default apiClient;
