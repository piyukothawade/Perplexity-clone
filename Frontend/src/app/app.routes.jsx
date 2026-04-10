import { createBrowserRouter } from "react-router";
import Login from "../app/features/auth/pages/Login";
import Register from "../app/features/auth/pages/Register";
import Dashboard from "../app/features/chat/pages/dashboard";
import Protected from "../app/features/auth/components/Protected";
import { Navigate } from "react-router";

export const router = createBrowserRouter([
    {
        path: "/login",
        element: <Login />
    },
    {
        path: "/register",
        element: <Register />
    },
    {
        path: "/",
        element: <Protected>
            <Dashboard />
        </Protected>
    },
    {
        path: "/dashboard",
        element: <Navigate to="/" replace />
    }
])