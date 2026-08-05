// src/routes/index.tsx
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import LoginPage from "@/pages/public/login";
import NotFoundPage from "@/pages/not-found";
import { LogsPage } from "@/pages/private/logs/logsPage";
import { ProtectedRoute } from "./guards/ProtectedRoute";
import { ManagerRoute } from "./guards/ManagerRoute";
import { ROUTES } from "./routes.config";

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [{ path: ROUTES.LOGIN, element: <LoginPage /> }],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            // O único endpoint privado deste template exige gestor — em
            // apps com mais telas, mova ManagerRoute para envolver só as
            // rotas que precisam dele.
            element: <ManagerRoute />,
            children: [{ path: ROUTES.LOGS, element: <LogsPage /> }],
          },
        ],
      },
    ],
  },
  { path: ROUTES.NOT_FOUND, element: <NotFoundPage /> },
]);
