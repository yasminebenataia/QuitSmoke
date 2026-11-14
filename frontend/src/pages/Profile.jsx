import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Camera, Trash2, Save, RotateCcw, Mail, User, Lock, Eye, EyeOff,
  ShieldCheck, FlaskConical, CalendarDays, CheckCircle2, AlertCircle,
} from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import { apiError, formatShortDate } from "../utils";
import "./Profile.css";

const MAX_BIO = 300;
const MAX_IMG = 2 * 1024 * 1024;
const STRENGTH = ["Trop court", "Faible", "Moyen", "Bon", "Excellent"];

function strength(pwd) {
  if (!pwd) return -1;
  let s = 0;
  if (pwd.length >= 8) s++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) s++;
  if (/\d/.test(pwd)) s++;
  if (/[^A-Za-z0-9]/.test(pwd)) s++;
  return pwd.length < 8 ? 0 : s;
}

const fromUser = (u) => ({
  first_name: u.first_name || "",
  last_name: u.last_name || "",
  email: u.email || "",
  bio: u.bio || "",
});

export default function Profile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const homePath = user.role === "addict" ? "/app/history" : "/app/following";
  const fileRef = useRef(null);
  const toastTimer = useRef(null);

  const [form, setForm] = useState(() => fromUser(user));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);

  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);

  const [demoBusy, setDemoBusy] = useState(false);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const flash = (type, text) => {
    setToast({ type, text });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const original = fromUser(user);
  const dirty = Object.keys(original).some((k) => form[k] !== original[k]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const previewName = `${form.first_name} ${form.last_name}`.trim() || "Ton nom";
  const isAddict = user.role === "addict";

  // ---------- Informations personnelles ----------
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/profile", form);
      updateUser(data);
      navigate(homePath, { state: { flash: "Profil mis à jour avec succès ✨" } });
    } catch (err) {
      flash("err", apiError(err));
      setSaving(false);
    }
  };

  // ---------- Photo ----------
  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return flash("err", "Format non supporté (JPG, PNG ou WebP)");
    }
    if (file.size > MAX_IMG) return flash("err", "Image trop lourde (2 Mo maximum)");

    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.post("/profile/avatar", fd);
      updateUser(data);
      flash("ok", "Photo de profil mise à jour 📸");
    } catch (err) {
      flash("err", apiError(err));
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    setUploading(true);
    try {
      const { data } = await api.delete("/profile/avatar");
      updateUser(data);
      flash("ok", "Photo supprimée");
    } catch (err) {
      flash("err", apiError(err));
    } finally {
      setUploading(false);
    }
  };

  // ---------- Mot de passe ----------
  const score = strength(pwd.next);
  const changePassword = async (e) => {
    e.preventDefault();
    if (pwd.next !== pwd.confirm) return flash("err", "Les nouveaux mots de passe ne correspondent pas");
    setPwdBusy(true);
    try {
      await api.put("/profile/password", { current_password: pwd.current, new_password: pwd.next });
      navigate(homePath, { state: { flash: "Mot de passe modifié 🔒" } });
    } catch (err) {
      flash("err", apiError(err));
      setPwdBusy(false);
    }
  };

  // ---------- Conversations d'exemple ----------
  const demo = async (action) => {
    setDemoBusy(true);
    try {
      if (action === "load") {
        await api.post("/history/demo");
        flash("ok", "4 conversations d'exemple ajoutées : va les voir dans l'Historique !");
      } else {
        const { data } = await api.delete("/history/demo");
        flash("ok", `${data.deleted} conversation(s) d'exemple supprimée(s)`);
      }
    } catch (err) {
      flash("err", apiError(err));
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === "ok" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />} {toast.text}
        </div>
      )}

      <div className="page-head">
        <h1>Mon profil</h1>
        <p>Personnalise tes informations, ta photo et la sécurité de ton compte.</p>
      </div>

      <div className="profile-grid">
        {/* ---------- Carte d'aperçu ---------- */}
        <aside className="profile-card glass">
          <div className="cover" />
          <div className="avatar-wrap">
            <Avatar user={{ ...user, full_name: previewName }} size={124} />
            <button type="button" className="cam-btn" onClick={() => fileRef.current.click()}
                    disabled={uploading} title="Changer la photo">
              <Camera size={18} />
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPick} />
          </div>

          <h2>{previewName}</h2>
          <span className="role-tag">{isAddict ? "En chemin vers l'arrêt" : "Proche accompagnant"}</span>

          <p className="p-mail"><Mail size={15} /> {form.email || "—"}</p>
          <p className="p-bio">{form.bio.trim() || "Ajoute une petite bio pour te présenter…"}</p>

          {user.created_at && (
            <p className="p-since"><CalendarDays size={15} /> Membre depuis le {formatShortDate(user.created_at)}</p>
          )}

          <div className="photo-actions">
            <button type="button" className="btn-soft" onClick={() => fileRef.current.click()} disabled={uploading}>
              <Camera size={16} /> {uploading ? "Envoi…" : "Changer la photo"}
            </button>
            {user.avatar_url && (
              <button type="button" className="btn-danger" onClick={removeAvatar} disabled={uploading}>
                <Trash2 size={16} /> Supprimer
              </button>
            )}
          </div>
          
        </aside>

        {/* ---------- Colonne des formulaires ---------- */}
        <div className="profile-forms">
          <form className="form-card glass" onSubmit={save}>
            <div className="form-title">
              <h3><User size={19} /> Informations personnelles</h3>
              {dirty && <span className="unsaved">● Modifications non enregistrées</span>}
            </div>

            <div className="row-2">
              <label className="pfield">
                <span>Prénom</span>
                <input value={form.first_name} onChange={set("first_name")} required maxLength={50} />
              </label>
              <label className="pfield">
                <span>Nom</span>
                <input value={form.last_name} onChange={set("last_name")} maxLength={50} />
              </label>
            </div>

            <label className="pfield">
              <span>Adresse e-mail</span>
              <input type="email" value={form.email} onChange={set("email")} required />
            </label>

            <label className="pfield">
              <span>Bio <em>{form.bio.length}/{MAX_BIO}</em></span>
              <textarea rows={4} maxLength={MAX_BIO} value={form.bio} onChange={set("bio")}
                        placeholder="Parle un peu de toi, de ta motivation…" />
            </label>

            <div className="form-actions">
              <button type="button" className="btn-soft" disabled={!dirty || saving}
                      onClick={() => setForm(fromUser(user))}>
                <RotateCcw size={16} /> Annuler
              </button>
              <button className="btn-solid" disabled={!dirty || saving}>
                <Save size={16} /> {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </form>

          <form className="form-card glass" onSubmit={changePassword}>
            <div className="form-title">
              <h3><ShieldCheck size={19} /> Sécurité</h3>
              <button type="button" className="eye-toggle" onClick={() => setShowPwd(!showPwd)}>
                {showPwd ? <EyeOff size={17} /> : <Eye size={17} />} {showPwd ? "Masquer" : "Afficher"}
              </button>
            </div>

            <label className="pfield">
              <span>Mot de passe actuel</span>
              <input type={showPwd ? "text" : "password"} value={pwd.current} required
                     onChange={(e) => setPwd({ ...pwd, current: e.target.value })} autoComplete="current-password" />
            </label>

            <div className="row-2">
              <label className="pfield">
                <span>Nouveau mot de passe</span>
                <input type={showPwd ? "text" : "password"} value={pwd.next} required minLength={8}
                       onChange={(e) => setPwd({ ...pwd, next: e.target.value })} autoComplete="new-password" />
              </label>
              <label className="pfield">
                <span>Confirmer</span>
                <input type={showPwd ? "text" : "password"} value={pwd.confirm} required
                       onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} autoComplete="new-password" />
              </label>
            </div>

            {score >= 0 && (
              <div className="strength">
                <div className="bars">
                  {[1, 2, 3, 4].map((n) => (
                    <i key={n} className={score >= n ? `on s${score}` : ""} />
                  ))}
                </div>
                <span>{STRENGTH[score]}</span>
              </div>
            )}

            <div className="form-actions">
              <button className="btn-solid" disabled={pwdBusy}>
                <Lock size={16} /> {pwdBusy ? "Modification…" : "Modifier le mot de passe"}
              </button>
            </div>
          </form>

          
        </div>
      </div>
    </div>
  );
}