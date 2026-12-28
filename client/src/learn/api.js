/**
 * ==========================================================
 * learn/api.js
 * ----------------------------------------------------------
 * Axios clients used by the quiz screens.
 *
 *   api       -> /api/quiz/*   (quiz platform endpoints)
 *   portalApi -> /api/*        (results-portal endpoints, e.g. students)
 *
 * The right token is attached automatically: pages under /admin use
 * the administrator session, everything else uses the student
 * session (the same sessions the results portal uses).
 * ==========================================================
 */

import axios from "axios";

const BASE = import.meta.env.VITE_API_URL;

const currentToken = () => {
  const inAdmin = window.location.pathname.startsWith("/admin");
  return localStorage.getItem(inAdmin ? "adminToken" : "studentToken");
};

const attachToken = (config) => {
  const token = currentToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
};

// A 401 (or a "deactivated" 403) means the session is no longer valid.
const handleExpired = (err) => {
  const status = err.response?.status;
  const message = err.response?.data?.message || "";
  const deactivated = status === 403 && /deactivated/i.test(message);

  if (status === 401 || deactivated) {
    const inAdmin = window.location.pathname.startsWith("/admin");
    if (inAdmin) {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("admin");
      window.location.href = "/admin/login";
    } else {
      localStorage.removeItem("studentToken");
      localStorage.removeItem("student");
      const path = window.location.pathname;
      if (path !== "/learn/welcome" && !path.includes("/login")) {
        window.location.href = "/student/login";
      }
    }
  }
  return Promise.reject(err);
};

const api = axios.create({ baseURL: `${BASE}/quiz` });
api.interceptors.request.use(attachToken);
api.interceptors.response.use((res) => res, handleExpired);

export const portalApi = axios.create({ baseURL: BASE });
portalApi.interceptors.request.use(attachToken);
portalApi.interceptors.response.use((res) => res, handleExpired);

export default api;
