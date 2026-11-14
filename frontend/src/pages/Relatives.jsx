import { useCallback, useEffect, useState } from "react";
import { Send, Users, MailCheck, Mail } from "lucide-react";
import api from "../api";
import { apiError, formatShortDate, initials } from "../utils";
import "./Family.css";

const RELATIONS = ["Mère", "Père", "Sœur", "Frère", "Autre"];
const STATUS = { pending: "En attente", accepted: "Acceptée", declined: "Refusée" };

export default function Relatives() {
  const [email, setEmail] = useState("");
  const [relation, setRelation] = useState("Mère");
  const [sent, setSent] = useState([]);
  const [relatives, setRelatives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [resendingId, setResendingId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = useCallback(async () => {
    const [s, r] = await Promise.all([
      api.get("/family/invitations/sent"),
      api.get("/family/relatives"),
    ]);
    setSent(s.data);
    setRelatives(r.data);
  }, []);

  useEffect(() => {
    load()
      .catch((err) => setMsg({ type: "err", text: apiError(err) }))
      .finally(() => setLoading(false));
  }, [load]);

  const reportEmailResult = (data) => {
    if (data.email_sent) {
      setMsg({
        type: "ok",
        text: `Invitation envoyée à ${data.invitee_email} ! Elle recevra un e-mail avec un lien vers Oneness.`,
      });
    } else {
      setMsg({
        type: "warn",
        text: "L'invitation est enregistrée, mais l'e-mail n'a pas pu être envoyé. Vérifie la configuration SMTP (message dans la console du serveur), puis clique sur « Renvoyer ».",
      });
    }
  };

  const invite = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    setBusy(true);
    try {
      const { data } = await api.post("/family/invitations", { email, relation });
      reportEmailResult(data);
      setEmail("");
      await load();
    } catch (err) {
      setMsg({ type: "err", text: apiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const resend = async (id) => {
    setMsg({ type: "", text: "" });
    setResendingId(id);
    try {
      const { data } = await api.post(`/family/invitations/${id}/resend`);
      reportEmailResult(data);
    } catch (err) {
      setMsg({ type: "err", text: apiError(err) });
    } finally {
      setResendingId(null);
    }
  };

  const cancel = async (id) => {
    try { await api.delete(`/family/invitations/${id}`); await load(); }
    catch (err) { setMsg({ type: "err", text: apiError(err) }); }
  };

  const remove = async (r) => {
    if (!window.confirm(`Retirer l'accès de ${r.full_name} ?`)) return;
    try { await api.delete(`/family/relatives/${r.relative_id}`); await load(); }
    catch (err) { setMsg({ type: "err", text: apiError(err) }); }
  };

  const invitations = sent.filter((i) => i.status !== "accepted");

  return (
    <div>
      <div className="page-head">
        <h1>Mes proches</h1>
        <p>Invite un membre de ta famille à suivre ton parcours, avec bienveillance.</p>
      </div>

      {msg.text && <div className={`banner ${msg.type}`} style={{ marginTop: 20 }}>{msg.text}</div>}

      <form className="invite-card glass" onSubmit={invite}>
        <h2>Inviter un proche</h2>
        <div className="relation-picker">
          {RELATIONS.map((r) => (
            <button type="button" key={r} className={`chip ${relation === r ? "on" : ""}`}
                    onClick={() => setRelation(r)}>{r}</button>
          ))}
        </div>
        <div className="invite-row">
          <input type="email" required placeholder="Adresse e-mail de ton proche"
                 value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn-solid" disabled={busy}>
            <Send size={16} /> {busy ? "Envoi de l'e-mail…" : "Envoyer"}
          </button>
        </div>
        <small>Ton proche recevra un e-mail avec un lien vers l'application. Il se connecte (ou crée son compte) avec cette même adresse pour voir ton invitation.</small>
      </form>

      <div className="family-grid">
        <section>
          <h3 className="sec-title">Proches qui me suivent</h3>
          {loading ? <div className="empty glass">Chargement…</div> : relatives.length === 0 ? (
            <div className="empty glass"><Users size={34} /><p>Personne ne te suit pour le moment.</p></div>
          ) : relatives.map((r) => (
            <div className="person-card glass" key={r.relative_id}>
              <div className="avatar">{initials(r.full_name)}</div>
              <div className="person-info">
                <b>{r.full_name}</b>
                <span>{r.relation} · depuis le {formatShortDate(r.since)}</span>
              </div>
              <button className="btn-danger" onClick={() => remove(r)}>Retirer</button>
            </div>
          ))}
        </section>

        <section>
          <h3 className="sec-title">Invitations envoyées</h3>
          {invitations.length === 0 ? (
            <div className="empty glass"><MailCheck size={34} /><p>Aucune invitation en cours.</p></div>
          ) : invitations.map((i) => (
            <div className="person-card glass" key={i.id}>
              <div className="avatar">{initials(i.invitee_email)}</div>
              <div className="person-info">
                <b>{i.invitee_email}</b>
                <span>{i.relation} · {formatShortDate(i.created_at)}</span>
              </div>
              <span className={`pill ${i.status}`}>{STATUS[i.status]}</span>
              {i.status === "pending" && (
                <>
                  <button className="btn-soft" disabled={resendingId === i.id} onClick={() => resend(i.id)}>
                    <Mail size={15} /> {resendingId === i.id ? "Envoi…" : "Renvoyer"}
                  </button>
                  <button className="btn-soft" onClick={() => cancel(i.id)}>Annuler</button>
                </>
              )}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}