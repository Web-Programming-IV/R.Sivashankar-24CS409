import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

export function getStoredToken() {
  return localStorage.getItem("slms_token");
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem("slms_token", token);
  } else {
    localStorage.removeItem("slms_token");
  }
}

const axiosInstance = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

axiosInstance.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    if (status === 401 && !url.includes("/auth/")) {
      setStoredToken(null);
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login/student";
      }
    }
    return Promise.reject(error);
  }
);

function formatAxiosError(error) {
  let message = error?.response?.data?.message;
  if (!message) {
    if (error?.request && !error?.response) {
      message = "Network error: unable to reach the server. Please check your connection or backend server.";
    } else {
      message = error?.message || "Request failed. Please try again.";
    }
  }
  const err = new Error(message);
  err.status = error?.response?.status;
  err.data = error?.response?.data;
  return err;
}

export async function apiRequest(endpoint, options = {}) {
  try {
    const response = await axiosInstance({
      url: endpoint,
      method: options.method || "GET",
      data: options.body,
      headers: options.headers,
      params: options.params,
    });
    return response.data;
  } catch (error) {
    throw formatAxiosError(error);
  }
}

export async function downloadCsv(endpoint, filename = "export.csv") {
  try {
    const response = await axiosInstance.get(endpoint, { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    throw formatAxiosError(error);
  }
}

export const api = {
  get: (url, params) => apiRequest(url, { method: "GET", params }),
  post: (url, body) => apiRequest(url, { method: "POST", body }),
  put: (url, body) => apiRequest(url, { method: "PUT", body }),
  patch: (url, body) => apiRequest(url, { method: "PATCH", body }),
  delete: (url) => apiRequest(url, { method: "DELETE" }),
  downloadCsv,
};
