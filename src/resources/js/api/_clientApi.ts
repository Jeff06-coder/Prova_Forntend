import axios, { AxiosError } from "axios";

/**
 * Cliente HTTP da API. Tudo vai para /api/... (o Nginx remove o prefixo e repassa ao Node).
 * Autenticação só pelo cookie auth_token, gravado pelo servidor (SameSite=Strict):
 * nenhum cabeçalho de autenticação, nada em localStorage/sessionStorage.
 */
const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true, // Envia o cookie auth_token
});

// Todo 401 apaga o cookie no navegador (sessão inválida ou expirada): o cookie não é HttpOnly justamente para isso
apiClient.interceptors.response.use(undefined, (error: unknown) => {
  const isUnauthorized = error instanceof AxiosError && error.response?.status === 401;

  if (isUnauthorized) {
    document.cookie = "auth_token=; Path=/; Max-Age=0; SameSite=Strict";
  }

  return Promise.reject(error);
});

export default apiClient;
