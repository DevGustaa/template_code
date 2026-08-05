// src/services/auth/auth.service.ts
import { api } from "@/lib/api";

export async function changeFirstAccessPassword(input: {
  newPassword: string;
}): Promise<void> {
  await api.post("/auth/first-access", input);
}
