// src/pages/not-found.tsx
import { Link } from "react-router-dom";
import { ROUTES } from "@/routes/routes.config";

export default function NotFoundPage() {
  return (
    <div style={{ textAlign: "center", marginTop: "4rem" }}>
      <h1>404 - Página não encontrada</h1>
      <Link to={ROUTES.LOGS}>Voltar para o início</Link>
    </div>
  );
}
