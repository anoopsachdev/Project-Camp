import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: automatically handle FormData
api.interceptors.request.use((config) => {
  // If the request contains FormData, let the browser set Content-Type with boundary
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If no response or not a 401, reject immediately
    if (!error.response || error.response.status !== 401 || !originalRequest) {
      return Promise.reject(error);
    }

    // Prevent infinite loops if already retried or if the failed request was refresh-token itself
    if (
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/refresh-token")
    ) {
      return Promise.reject(error);
    }

    const isAuthCheck = originalRequest.url?.includes("/auth/current-user");
    const isPublicAuth =
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/register") ||
      originalRequest.url?.includes("/auth/forgot-password") ||
      originalRequest.url?.includes("/auth/reset-password") ||
      originalRequest.url?.includes("/auth/verify-email");
    const hasSession = localStorage.getItem("isLoggedIn") === "true";

    // If it's a public auth endpoint, current-user check, or no known session exists, do not attempt refresh
    if (isPublicAuth || isAuthCheck || !hasSession) {
      if (isAuthCheck || !hasSession) {
        localStorage.removeItem("isLoggedIn");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
      }
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      await api.post("/auth/refresh-token");
      return api(originalRequest);
    } catch (refreshError) {
      // If refresh fails, clear all session state and redirect if needed
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");

      const publicPaths = [
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
      ];
      if (
        !publicPaths.some((path) => window.location.pathname.startsWith(path))
      ) {
        window.location.href = "/login";
      }

      return Promise.reject(refreshError);
    }
  },
);

export default api;
