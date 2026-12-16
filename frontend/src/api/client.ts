import axios, { type AxiosInstance } from "axios";

// Key under which the JWT access token is stored in localStorage.
const TOKEN_STORAGE_KEY = "vernicredit_token";

// Base URL comes from the Next.js environment variable.
// NEXT_PUBLIC_* is available both on the client and on the server.
// Defaults to an empty string so that browser requests use relative paths
// (/api/...) routed through the Nginx reverse proxy in production.
// For local development without Nginx, set
// NEXT_PUBLIC_API_URL=http://localhost:8000 in frontend/.env.local.
const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "";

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
  // Role codes assigned to the user (e.g. "client", "manager", "admin").
  roles?: string[];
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

// A single chat message inside an application thread.
export interface ApplicationMessage {
  id: number;
  application_id: number;
  sender_id: number | null;
  // Delivery channel, e.g. "lk" for the personal cabinet chat.
  channel: string;
  text: string;
  created_at: string;
}

// Payload accepted by PATCH /api/auth/me.
export interface ProfileUpdatePayload {
  full_name?: string | null;
  phone?: string | null;
}

// ---- Admin CRM types ----

// An application enriched with the owner identity for the manager CRM.
export interface AdminApplication extends Application {
  user_email: string | null;
  user_name: string | null;
}

// Payload accepted by PATCH /api/admin/applications/{id}.
export interface AdminApplicationUpdate {
  status?: string;
  final_percent?: number | null;
  total_returned?: number | null;
  total_commission?: number | null;
  comment?: string;
}

// A registered client enriched with aggregate stats for the CRM.
// Mirrors the backend AdminClientOut schema.
export interface AdminClientItem {
  id: number;
  email: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  applications_count: number;
  total_returned: number | null;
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

// Updates the authenticated user's own profile (name and/or phone) and returns
// the refreshed record. Backed by PATCH /api/auth/me.
export async function updateMyProfile(
  payload: ProfileUpdatePayload,
): Promise<User> {
  const { data } = await apiClient.patch<User>("/api/auth/me", payload);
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

// Creates an anonymous draft application for a not-yet-registered visitor.
// The backend returns the draft record plus a one-time token that is later
// exchanged for a real application right after registration/login.
export interface DraftAuditPayload {
  credit_type: CreditType;
  bank: string;
  loan_amount: number;
}

export interface DraftAuditResponse {
  draft_token: string;
  application?: Application;
}

export async function createDraftAudit(
  payload: DraftAuditPayload,
): Promise<DraftAuditResponse> {
  const { data } = await apiClient.post<DraftAuditResponse>(
    "/api/applications/draft",
    payload,
  );
  return data;
}

// Claims a previously created anonymous draft: the backend binds it to the
// now-authenticated user and returns the real application record.
export async function claimDraftApplication(
  draftToken: string,
): Promise<Application> {
  const { data } = await apiClient.post<Application>(
    `/api/applications/claim/${draftToken}`,
  );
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

// Submits the uploaded document package of an application for legal review.
// The backend moves the application into the "audit" status.
export async function submitApplicationForReview(
  applicationId: number,
): Promise<Application> {
  const { data } = await apiClient.post<Application>(
    `/api/applications/${applicationId}/submit`,
  );
  return data;
}

// ---- Application chat API ----

// Fetches the chat history of an application the user owns.
// The list is empty when the thread has no messages yet.
export async function getApplicationMessages(
  applicationId: number,
): Promise<ApplicationMessage[]> {
  const { data } = await apiClient.get<ApplicationMessage[]>(
    `/api/applications/${applicationId}/messages`,
  );
  return data;
}

// Appends a client message to the application chat thread.
export async function sendApplicationMessage(
  applicationId: number,
  text: string,
): Promise<ApplicationMessage> {
  const { data } = await apiClient.post<ApplicationMessage>(
    `/api/applications/${applicationId}/messages`,
    { text },
  );
  return data;
}

// Requests a callback: the backend stores the phone on the profile and drops a
// system message into the chat thread. Returns the created message.
export async function requestCallback(
  applicationId: number,
  phone: string,
): Promise<ApplicationMessage> {
  const { data } = await apiClient.post<ApplicationMessage>(
    `/api/applications/${applicationId}/callback`,
    { phone },
  );
  return data;
}

// ---- Admin CRM API ----

// Fetches every application for the manager CRM, optionally filtered by status.
// A status of "all" (or an empty value) returns the full list.
export async function getAdminApplications(
  status?: string,
): Promise<AdminApplication[]> {
  const params =
    status && status !== "all" ? { status } : undefined;
  const { data } = await apiClient.get<AdminApplication[]>(
    "/api/admin/applications",
    { params },
  );
  return data;
}

// Updates a single application (status, payout figures, comment) and returns
// the refreshed record.
export async function updateAdminApplication(
  applicationId: number,
  payload: AdminApplicationUpdate,
): Promise<AdminApplication> {
  const { data } = await apiClient.patch<AdminApplication>(
    `/api/admin/applications/${applicationId}`,
    payload,
  );
  return data;
}

// Downloads a client document through an authenticated request, then triggers
// a browser download. The filename is taken from the content-disposition
// header when present, otherwise the provided fallback is used.
export async function downloadAdminDocument(
  documentId: number,
  fallbackFilename?: string,
): Promise<void> {
  const response = await apiClient.get(
    `/api/admin/documents/${documentId}/download`,
    { responseType: "blob" },
  );

  const blob = response.data as Blob;
  const objectUrl = window.URL.createObjectURL(blob);

  // Parse "filename=..." (regular or RFC 5987 encoded) from the header.
  const disposition =
    (response.headers?.["content-disposition"] as string | undefined) ?? "";
  let filename = fallbackFilename || `document-${documentId}.pdf`;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  if (encoded?.[1]) {
    filename = decodeURIComponent(encoded[1]);
  } else if (plain?.[1]) {
    filename = plain[1];
  }

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(objectUrl);
}

// ---- Admin CRM chat + clients API ----

// Fetches the full chat history of an application for the manager CRM.
export async function getAdminApplicationMessages(
  applicationId: number,
): Promise<ApplicationMessage[]> {
  const { data } = await apiClient.get<ApplicationMessage[]>(
    `/api/admin/applications/${applicationId}/messages`,
  );
  return data;
}

// Posts a manager reply into the application chat thread and returns it.
export async function sendAdminApplicationMessage(
  applicationId: number,
  text: string,
): Promise<ApplicationMessage> {
  const { data } = await apiClient.post<ApplicationMessage>(
    `/api/admin/applications/${applicationId}/messages`,
    { text },
  );
  return data;
}

// Fetches every registered client with their application stats.
export async function getAdminClients(): Promise<AdminClientItem[]> {
  const { data } = await apiClient.get<AdminClientItem[]>("/api/admin/clients");
  return data;
}

export { TOKEN_STORAGE_KEY, baseURL };
export default apiClient;
