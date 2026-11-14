import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { History as HistoryIcon, Users, Heart, LogOut, Wind, CheckCircle2 } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import "./AppLayout.css";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(0);
  const [flash, setFlash] = useState(null);

  // Badge de notification : invitations reçues en attente (côté proche)
  const refreshBadge = useCallback(() => {
    if (user.role !== "relative") return;
    api.get("/family/invitations/received")
      .then(({ data }) => setPending(data.length))
      .catch(() => {});
  }, [user.role]);

  useEffect(() => { refreshBadge(); }, [refreshBadge]);

  // Message transmis par une autre page via navigate(..., { state: { flash } })
  useEffect(() => {
    const message = location.state?.flash;
    if (!message) return;
    setFlash(message);
    navigate(location.pathname + location.search, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 4000);
    return () => clearTimeout(t);
  }, [flash]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="shell">
      {flash && (
        <div className="flash-toast">
          <CheckCircle2 size={18} /> {flash}
        </div>
      )}

      <aside className="sidebar">
        <div className="side-logo"><Wind size={22} /> Oneness</div>

        <nav className="side-nav">
          {user.role === "addict" ? (
            <>
              <NavLink to="/app/history"><HistoryIcon size={19} /> Historique</NavLink>
              <NavLink to="/app/relatives"><Users size={19} /> Mes proches</NavLink>
            </>
          ) : (
            <NavLink to="/app/following">
              <Heart size={19} /> Suivi
              {pending > 0 && <span className="badge">{pending}</span>}
            </NavLink>
          )}
        </nav>

        <div className="side-user">
          <NavLink
            to="/app/profile"
            title="Modifier mon profil"
            className={({ isActive }) => "side-user-link" + (isActive ? " active" : "")}
          >
            <Avatar user={user} size={44} />
            <div className="side-user-info">
              <b>{user.full_name}</b>
              <span>{user.role === "addict" ? "Mon parcours" : "Proche"}</span>
            </div>
          </NavLink>
          <button className="logout" onClick={handleLogout} title="Se déconnecter">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet context={{ refreshBadge }} />
      </main>
    </div>
  );
}