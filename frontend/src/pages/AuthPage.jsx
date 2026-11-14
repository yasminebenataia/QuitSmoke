import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock, User, Eye, EyeOff, Wind, ArrowRight, CheckCircle2 } from "lucide-react";
import BackgroundSlider from "../components/BackgroundSlider";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import "./AuthPage.css";

// Une seule image, fixe (pas de défilement)
const AUTH_IMAGES = ["/images/hero1.png"];

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const justRegistered = !isRegister && location.state?.registered;

  const [params] = useSearchParams();
  const invited = params.get("invite") === "1";

  const [form, setForm] = useState({
    full_name: "",
    email: location.state?.email || params.get("email") || "",
    password: "",
    confirm: "",
    role: params.get("role") === "relative" ? "relative" : "addict",
  });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const showError = (err) => {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string") setError(detail);
    else if (Array.isArray(detail)) setError(detail[0]?.msg || "Données invalides");
    else setError("Impossible de contacter le serveur");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (isRegister) {
      if (form.password !== form.confirm) {
        return setError("Les mots de passe ne correspondent pas");
      }
      setLoading(true);
      try {
        await api.post("/auth/register", {
          full_name: form.full_name,
          email: form.email,
          password: form.password,
          role: form.role,
        });
        setSuccess(true);
        timer.current = setTimeout(() => {
          navigate("/login", { state: { registered: true, email: form.email } });
        }, 2000);
      } catch (err) {
        showError(err);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", {
        email: form.email,
        password: form.password,
      });
      login(data.access_token, data.user);
      navigate("/dashboard");
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <BackgroundSlider images={AUTH_IMAGES} blur />

      <Link to="/" className="auth-brand"><Wind size={22} /> Oneness</Link>

      <div className="auth-card">
        {success ? (
          <div className="auth-success">
            <CheckCircle2 size={64} />
            <h1>Inscription réussie !</h1>
            <p className="auth-sub">Redirection vers la page de connexion…</p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="auth-logo"><Wind size={30} /></div>
            <h1>{isRegister ? "Créer un compte" : "Bienvenue"}</h1>
            <p className="auth-sub">
              {isRegister
                ? "Commence ton chemin vers une vie sans cigarette"
                : "Connecte-toi pour continuer ton parcours"}
            </p>

            {justRegistered && (
              <p className="auth-ok">Inscription réussie ! Connecte-toi pour continuer.</p>
            )}

            {invited && !justRegistered && (
              <p className="auth-ok">
                {isRegister
                  ? "Tu as reçu une invitation 💌 Inscris-toi pour la voir."
                  : "Tu as reçu une invitation 💌 Connecte-toi pour la voir."}
              </p>
            )}

            {isRegister && (
              <>
                <div className="role-switch">
                  <button type="button" className={form.role === "addict" ? "on" : ""}
                          onClick={() => setForm({ ...form, role: "addict" })}>
                    Je veux arrêter
                  </button>
                  <button type="button" className={form.role === "relative" ? "on" : ""}
                          onClick={() => setForm({ ...form, role: "relative" })}>
                    Je suis un proche
                  </button>
                </div>
                <div className="field"><User size={18} />
                  <input placeholder="Nom complet" value={form.full_name}
                         onChange={set("full_name")} required minLength={2} />
                </div>
              </>
            )}

            <div className="field"><Mail size={18} />
              <input type="email" placeholder="Adresse e-mail" value={form.email}
                     onChange={set("email")} required />
            </div>

            <div className="field"><Lock size={18} />
              <input type={showPwd ? "text" : "password"} placeholder="Mot de passe"
                     minLength={8} value={form.password} onChange={set("password")} required />
              <button type="button" className="eye" onClick={() => setShowPwd(!showPwd)}>
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {isRegister && (
              <div className="field"><Lock size={18} />
                <input type={showPwd ? "text" : "password"} placeholder="Confirmer le mot de passe"
                       value={form.confirm} onChange={set("confirm")} required />
              </div>
            )}

            {error && <p className="auth-error">{error}</p>}

            <button className="auth-submit" disabled={loading}>
              {loading ? "Patiente…" : isRegister ? "Sign up" : "Sign in"} <ArrowRight size={18} />
            </button>

            <p className="auth-switch">
              {isRegister ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
              <Link to={isRegister ? "/login" : "/register"}>
                {isRegister ? "Sign in" : "Sign up"}
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}