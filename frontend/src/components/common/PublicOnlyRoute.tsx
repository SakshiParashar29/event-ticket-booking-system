import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

export default function PublicOnlyRoute() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-600">Checking your session...</p>
      </div>
    );
  }

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={user.role === "ADMIN" ? "/admin" : "/events"}
        replace
      />
    );
  }

  return <Outlet />;
}