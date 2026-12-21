import { announceBlacklist } from '@/lib/blacklistToast';
import { handleBlacklistError } from '@/lib/blacklist';
import axios from 'axios';
import { getToken, logout } from '@/lib/auth';

// API base URL: relative /api works in dev (Vite proxy ? localhost:3000) and avoids CORS entirely.
// Set VITE_API_BASE_URL to an absolute URL in production builds if the API is on a different host.
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

if (import.meta.env.PROD && !import.meta.env.VITE_API_BASE_URL) {
  console.error('VITE_API_BASE_URL was not set when this app was built: falling back to /api on the same host.');
}

const client = axios.create({ baseURL });

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// App.jsx injects a callback (it owns the router), so this file never touches window.location.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

let onPasswordChangeRequired = () => {};
export const setPasswordChangeRequiredHandler = (fn) => {
  onPasswordChangeRequired = fn;
};

client.interceptors.response.use(
  (response) => {
    if (response.config?.method && response.config.method !== 'get') announceBlacklist(response.data);
    return response;
  },
  (error) => {
    // A 401 from the sign-in call itself just means wrong credentials: the login form shows it; nothing to log out of.
    const isLoginCall = String(error.config?.url ?? '').endsWith('/auth/login');
    if (error.response?.status === 401 && !isLoginCall) {
      logout();
      onUnauthorized();
    }
    if (error.response?.status === 403 && error.response.data?.error?.name === 'PasswordChangeRequired') {
      onPasswordChangeRequired();
    }
    // A blacklisted person: the popup; an administrator's override repeats the request once.
    return handleBlacklistError(error, client);
  },
);

// Friendly, plain English error parser. Strips raw status codes (500, 400, 409) and database jargon
// so Chamber administrative users receive clear, actionable messages.
export function parseApiError(error) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  const body = data?.error;

  // 1. If backend returned a specific error message
  if (body?.message) {
    let cleanMessage = String(body.message);
    cleanMessage = cleanMessage
      .replace(/participants_type_identifier_uq/gi, "identification number")
      .replace(/duplicate key value violates unique constraint/gi, "already registered in the registry")
      .replace(/Key \(identifier\)=\((.*?)\) already exists/gi, 'The registration/NIC number "$1" is already registered')
      .replace(/violates unique constraint/gi, "already exists in the Chamber registry");

    return {
      title: body.name ?? "Notice",
      detail: cleanMessage,
      issues: Array.isArray(body.details) ? body.details : undefined,
    };
  }

  // 2. If response data is a short string
  if (typeof data === "string" && data.length < 200 && !data.includes("<!DOCTYPE")) {
    return { title: "Notice", detail: data };
  }

  // 3. Clear human-readable fallbacks by HTTP meaning (no technical numbers shown to users)
  if (status === 409) {
    return { title: "Already Registered", detail: "This applicant or identification number is already registered in the system." };
  }
  if (status === 400) {
    return { title: "Validation Check", detail: "Please double-check the required fields and ensure the information entered is valid." };
  }
  if (status === 401) {
    return { title: "Session Expired", detail: "Your administrative session has expired. Please log in again." };
  }
  if (status === 403) {
    return { title: "Access Restricted", detail: "You do not have administrative clearance to perform this action." };
  }
  if (status === 404) {
    return { title: "Not Found", detail: "The requested record or application could not be found." };
  }
  if (status >= 500) {
    return { title: "Server Notice", detail: "The Chamber server encountered a temporary issue. Please try again shortly." };
  }

  // 4. Network or connection errors
  if (error?.request && !error.response) {
    return { title: "Connection Issue", detail: "Cannot connect to the Chamber server. Please check your network connection." };
  }

  return { title: "Notice", detail: error?.message || "The operation could not be completed. Please try again." };
}

// User-friendly, plain English message for toasts without cryptic status codes
export function apiErrorMessage(error) {
  const { detail, issues } = parseApiError(error);
  if (!issues?.length) return detail;

  const fieldMap = {
    displayName: "Full Name",
    nic: "NIC / Identification",
    dateOfBirth: "Date of Birth",
    mobile: "Mobile Number",
    email: "Email Address",
    address: "Postal Address",
    district: "District",
    identifier: "Business Registration No",
    registeredName: "Registered Entity Name",
  };

  const cleanIssues = issues.map((i) => {
    const fieldKey = i.path?.[i.path.length - 1] ?? "field";
    const friendlyName = fieldMap[fieldKey] || fieldKey;
    return friendlyName + ": " + i.message;
  });

  return detail + " (" + cleanIssues.join(", ") + ")";
}

export { client };
export default client;

