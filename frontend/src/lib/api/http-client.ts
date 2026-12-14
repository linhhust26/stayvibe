import "server-only";

/**
 * Lỗi trả về từ backend, giữ nguyên errorCode và fieldErrors để giao diện hiển thị đúng ngữ cảnh.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errorCode?: string,
    public readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiErrorBody {
  message?: string;
  errorCode?: string;
  fieldErrors?: Record<string, string>;
}

export function getApiBaseUrl(): string | undefined {
  const apiBaseUrl = process.env.STAYVIBE_API_BASE_URL?.trim();
  return apiBaseUrl ? apiBaseUrl.replace(/\/$/, "") : undefined;
}

export function isMockApiEnabled(): boolean {
  return getApiBaseUrl() === undefined;
}

interface RequestOptions {
  revalidateSeconds?: number;
  /** Access token Keycloak – gửi dưới dạng "Authorization: Bearer ..." tới Spring Boot (OAuth2 Resource Server). */
  accessToken?: string;
}

function buildHeaders(accessToken: string | undefined, hasJsonBody: boolean): HeadersInit {
  return {
    Accept: "application/json",
    ...(hasJsonBody ? { "Content-Type": "application/json" } : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
}

function requireApiBaseUrl(): string {
  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) {
    throw new Error("STAYVIBE_API_BASE_URL chưa được cấu hình");
  }
  return apiBaseUrl;
}

async function parseResponse<T>(response: Response, path: string): Promise<T> {
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      response.status,
      errorBody?.message ?? `Yêu cầu ${path} thất bại (${response.status})`,
      errorBody?.errorCode,
      errorBody?.fieldErrors ?? {},
    );
  }
  return (await response.json()) as T;
}

export async function getJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${requireApiBaseUrl()}${path}`, {
    headers: buildHeaders(options.accessToken, false),
    // Dữ liệu theo người dùng (có token) không bao giờ được cache dùng chung.
    ...(options.revalidateSeconds === undefined || options.accessToken
      ? { cache: "no-store" as const }
      : { next: { revalidate: options.revalidateSeconds } }),
  });
  return parseResponse<T>(response, path);
}

export async function postJson<T>(path: string, body?: unknown, options: Pick<RequestOptions, "accessToken"> = {}): Promise<T> {
  const response = await fetch(`${requireApiBaseUrl()}${path}`, {
    method: "POST",
    headers: buildHeaders(options.accessToken, body !== undefined),
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  return parseResponse<T>(response, path);
}
