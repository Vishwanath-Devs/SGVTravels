
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  MessageSquare,
  LogOut,
  Compass,
  ExternalLink,
} from "lucide-react";
import { adminLogout } from "../services/adminApi";
import "./admin.css";

export default function AdminLayout() {
  const navigate = useNavigate();

  function handleLogout() {
    adminLogout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a href="/" className="admin-sidebar-brand">
          <Compass size={27} />
          <span>
            SGV <strong>TRAVELS</strong>
            <small>ADMIN PANEL</small>
          </span>
        </a>

        <div className="admin-nav-label">WORKSPACE</div>

        <nav className="admin-navigation">
          <NavLink to="/admin" end>
            <LayoutDashboard size={19} />
            Dashboard
          </NavLink>

          <NavLink to="/admin/packages">
            <Package size={19} />
            Manage Packages
          </NavLink>

          <NavLink to="/admin/enquiries">
            <MessageSquare size={19} />
            Customer Enquiries
          </NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <a href="/" target="_blank" rel="noreferrer">
            <ExternalLink size={17} />
            View Website
          </a>

          <button onClick={handleLogout}>
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span>SGV TRAVELS</span>
            <strong>Administration</strong>
          </div>

          <span className="admin-user-label">
            <span className="admin-online-dot" />
            Administrator
          </span>
        </header>

        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
