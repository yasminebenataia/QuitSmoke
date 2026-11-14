import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Bell, Heart, ArrowRight, Check, X } from "lucide-react";
import api from "../api";
import { apiError, formatShortDate, initials } from "../utils";
import "./Family.css";

export default function Following() {
  const { refreshBadge } = useOutletContext();
  const [invites, setInvites] = useState([]);
  const [following, setFollowing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = useCallback(async () => {
    const [i, f] = await Promise.all([
      api.get("/family/invitations/received"),
      api.get("/family/following"),
    ]);
    setInvites(i.data);
    setFollowing(f.data);
  }, []);

  useEffect(() => {
    load()
      .catch((err) => setMsg({ type: "err", text: apiError(err) }))
      .finally(() => setLoading(false));
  }, [load]);

  const answer = async (id, action) => {
    try {
      await api.post(`/family/invitations/${id}/${action}`);
      setMsg({
        type: "ok",
        text: action === "accept" ? "Invitation acceptée : tu peux maintenant suivre cette personne." : "Invitation refusée.",
      });
      await load();
      refreshBadge();
    } catch (err) {
      setMsg({ type: "err", text: apiError(err) });
    }
  };

  return (
    <div>
      <div className="page-head">
        <h1>Suivi</h1>
        <p>Accompagne tes proches dans leur parcours, en lecture seule et avec bienveillance.</p>
      </div>

      {msg.text && <div className={`banner ${msg.type}`} style={{ marginTop: 20 }}>{msg.text}</div>}

      <h3 className="sec-title" style={{ marginTop: 28 }}>
        <Bell size={18} /> Invitations reçues {invites.length > 0 && <span className="badge-inline">{invites.length}</span>}
      </h3>
      {loading ? <div className="empty glass">Chargement…</div> : invites.length === 0 ? (
        <div className="empty glass"><Bell size={34} /><p>Aucune invitation en attente.</p></div>
      ) : invites.map((i) => (
        <div className="person-card glass" key={i.id}>
          <div className="avatar">{initials(i.addict_name)}</div>
          <div className="person-info">
            <b>{i.addict_name}</b>
            <span>t'invite à suivre son parcours · en tant que {i.relation.toLowerCase()} · {formatShortDate(i.created_at)}</span>
          </div>
          <button className="btn-solid" onClick={() => answer(i.id, "accept")}><Check size={16} /> Accepter</button>
          <button className="btn-danger" onClick={() => answer(i.id, "decline")}><X size={16} /> Refuser</button>
        </div>
      ))}

      <h3 className="sec-title" style={{ marginTop: 34 }}><Heart size={18} /> Personnes que je suis</h3>
      {!loading && following.length === 0 ? (
        <div className="empty glass"><Heart size={34} /><p>Tu ne suis personne pour le moment.</p></div>
      ) : (
        <div className="follow-grid">
          {following.map((f) => (
            <Link to={`/app/following/${f.addict_id}`} className="follow-card glass" key={f.addict_id}>
              <div className="avatar big">{initials(f.full_name)}</div>
              <b>{f.full_name}</b>
              <span>Tu es son/sa {f.relation.toLowerCase()} · depuis le {formatShortDate(f.since)}</span>
              <em>Voir le suivi <ArrowRight size={15} /></em>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}