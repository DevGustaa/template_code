// src/lib/error-message.ts
import axios from "axios";

/**
 * Extrai a mensagem de erro que o backend devolve (envelope do
 * AllExceptionsFilter: `{ code, message, ... }`), caindo no texto padrão
 * quando o erro não vem da API ou não traz `message`.
 */
export function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && err.response?.data?.message) {
    const { message } = err.response.data as { message: unknown };
    return Array.isArray(message) ? message.join(", ") : String(message);
  }
  return fallback;
}

export function isNotFoundError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 404;
}
