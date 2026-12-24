export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export interface HealthResponse {
  status: string;
  service: string;
  environment: string;
  storageMode: "mongodb" | "memory-dev";
  persistentStorage: boolean;
  timestamp: string;
  uptimeSeconds: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: "customer" | "admin";
  createdAt?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token: string;
  user: AuthUser;
}

export interface ApiProduct {
  id: string;
  name: string;
  category: string;
  flavour: string;
  price: number;
  stock: number;
  isAvailable: boolean;
  description: string;
  featured?: boolean;
  imageKey?: string;
  imageUrl?: string;
  ingredients?: string[];
  availableSizes?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductsResponse {
  success: boolean;
  count: number;
  categories?: string[];
  flavours?: string[];
  products: ApiProduct[];
}

export interface EnquiryPayload {
  type?: "contact" | "custom-cake";
  name: string;
  email?: string;
  phone?: string;
  productName?: string;
  flavour?: string;
  shape?: string;
  approximateSize?: string;
  preferredDeliveryDate?: string;
  designRequirements?: string;
  message?: string;
}

export interface ApiEnquiry {
  id: string;
  referenceId: string;
  seenByAdmin?: boolean;
  type: "contact" | "custom-cake";
  name: string;
  email: string;
  phone: string;
  productName?: string;
  flavour?: string;
  shape?: string;
  approximateSize?: string;
  preferredDeliveryDate?: string;
  designRequirements?: string;
  referenceImageUrl?: string;
  message: string;
  status: string;
  internalNotes?: string;
  quotedPrice?: number | null;
  createdAt: string;
}

export interface OrderItemPayload {
  productId: string;
  quantity: number;
}

export interface ApiOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  preferredDeliveryDate?: string;
  instructions?: string;
  items: Array<{
    productId: string;
    name: string;
    flavour?: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
}

export interface BakerySettings {
  bakeryName: string;
  email: string;
  phone: string;
  address: string;
  hours: string;
  codEnabled: boolean;
}

const TOKEN_STORAGE_KEY = "sweetspot_auth_token";

export function getApiBaseUrl(): string {
  const configured = import.meta.env["VITE_API_URL"]?.trim();
  return (configured || "http://localhost:5000").replace(/\/+$/, "");
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers: customHeaders, auth = true, ...rest } = options;
  const headers = new Headers(customHeaders);

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (!isFormData && body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getAuthToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const init: RequestInit = {
    ...rest,
    headers,
  };
  if (body !== undefined) {
    init.body = isFormData ? body : JSON.stringify(body);
  }

  const response = await fetch(url, init);
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && "message" in data && typeof data.message === "string"
        ? data.message
        : null) || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

export function checkBackendHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/api/health", { auth: false });
}

// --- Auth ---
export function registerCustomer(payload: {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function loginUser(payload: { email: string; password: string }): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function loginAdmin(payload: { email: string; password: string }): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/admin/login", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function fetchMe(): Promise<{ success: boolean; user: AuthUser }> {
  return apiRequest<{ success: boolean; user: AuthUser }>("/api/auth/me");
}

export function fetchCustomers(): Promise<{ success: boolean; count: number; customers: AuthUser[] }> {
  return apiRequest("/api/auth/customers");
}

// --- Products ---
export function fetchProducts(
  params: { q?: string; category?: string; flavour?: string; includeUnavailable?: boolean } = {},
): Promise<ProductsResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.category && params.category !== "All") search.set("category", params.category);
  if (params.flavour && params.flavour !== "All") search.set("flavour", params.flavour);
  if (params.includeUnavailable) search.set("includeUnavailable", "true");
  const queryString = search.toString();
  return apiRequest<ProductsResponse>(`/api/products${queryString ? `?${queryString}` : ""}`, {
    auth: false,
  });
}

export function createProduct(payload: FormData | Record<string, unknown>): Promise<{ success: boolean; product: ApiProduct }> {
  return apiRequest("/api/products", { method: "POST", body: payload });
}

export function updateProduct(id: string, payload: FormData | Record<string, unknown>): Promise<{ success: boolean; product: ApiProduct }> {
  return apiRequest(`/api/products/${id}`, { method: "PUT", body: payload });
}

export function deleteProduct(id: string): Promise<{ success: boolean; message: string }> {
  return apiRequest(`/api/products/${id}`, { method: "DELETE" });
}

// --- Enquiries ---
export function submitEnquiry(payload: EnquiryPayload | FormData): Promise<{ success: boolean; message: string; enquiry: ApiEnquiry }> {
  return apiRequest("/api/enquiries", {
    method: "POST",
    body: payload,
  });
}

export function fetchEnquiries(): Promise<{
  success: boolean;
  count: number;
  unseenCount?: number;
  enquiries: ApiEnquiry[];
}> {
  return apiRequest("/api/enquiries");
}

export function fetchEnquiryById(id: string): Promise<{ success: boolean; enquiry: ApiEnquiry }> {
  return apiRequest(`/api/enquiries/${id}`, { auth: false });
}

export function updateEnquiry(
  id: string,
  payload: { status?: string; internalNotes?: string; quotedPrice?: number | null; seenByAdmin?: boolean },
): Promise<{ success: boolean; enquiry: ApiEnquiry }> {
  return apiRequest(`/api/enquiries/${id}`, { method: "PUT", body: payload });
}

export function fetchProductById(id: string): Promise<{ success: boolean; product: ApiProduct }> {
  return apiRequest(`/api/products/${id}`, { auth: false });
}

// --- Orders ---
export function createOrder(payload: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  preferredDeliveryDate?: string;
  instructions?: string;
  items: OrderItemPayload[];
  paymentMethod?: "cod" | "online-test";
}): Promise<{ success: boolean; message: string; order: ApiOrder }> {
  return apiRequest("/api/orders", { method: "POST", body: payload });
}

export function fetchMyOrders(): Promise<{ success: boolean; count: number; orders: ApiOrder[] }> {
  return apiRequest("/api/orders/my");
}

export function fetchAllOrders(): Promise<{ success: boolean; count: number; statuses: string[]; orders: ApiOrder[] }> {
  return apiRequest("/api/orders");
}

export function updateOrderStatus(id: string, orderStatus: string): Promise<{ success: boolean; order: ApiOrder }> {
  return apiRequest(`/api/orders/${id}/status`, { method: "PUT", body: { orderStatus } });
}

// --- Payments (Razorpay Test Mode) ---
export function createPaymentOrder(orderId: string): Promise<{
  success: boolean;
  mode: "razorpay-test" | "sandbox-test";
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  order: ApiOrder;
}> {
  return apiRequest("/api/payments/create-order", { method: "POST", body: { orderId } });
}

export function verifyPayment(payload: {
  orderId: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  testOutcome?: "success" | "failed" | "cancelled";
}): Promise<{ success: boolean; message: string; order: ApiOrder }> {
  return apiRequest("/api/payments/verify", { method: "POST", body: payload });
}

// --- Settings ---
export function fetchSettings(): Promise<{ success: boolean; settings: BakerySettings }> {
  return apiRequest("/api/settings", { auth: false });
}

export function updateSettings(payload: Partial<BakerySettings>): Promise<{ success: boolean; message: string; settings: BakerySettings }> {
  return apiRequest("/api/settings", { method: "PUT", body: payload });
}
