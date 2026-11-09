
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { verifyAdmin } from "../services/adminApi";

export default function ProtectedRoute() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      try {
        await verifyAdmin();

        if (active) {
          setStatus("authorized");
        }
      } catch {
        localStorage.removeItem("sgv_admin_token");

        if (active) {
          setStatus("unauthorized");
        }
      }
    }

    if (!localStorage.getItem("sgv_admin_token")) {
      setStatus("unauthorized");
    } else {
      checkAdmin();
    }

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="admin-loading">
        <span className="admin-spinner" />
        <p>Verifying administrator access...</p>
      </div>
    );
  }

  if (status === "unauthorized") {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
