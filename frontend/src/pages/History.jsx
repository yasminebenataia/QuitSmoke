import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CalendarDays, MessageSquare, Sparkles, Eye, ArrowLeft, Clock, Layers, RefreshCw, FlaskConical,
} from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { apiError, dayLabel, formatFullDate, formatTime } from "../utils";
import "./History.css";

const FILTERS = [
  { label: "Aujourd'hui", days: 1 },
  { label: "3 jours", days: 3 },
  { label: "5 jours", days: 5 },
  { label: "7 jours", days: 7 },
  { label: "30 jours", days: 30 },
];

export default function History() {
  const { addictId } = useParams();
  const { user } = useAuth();
  const readOnly = user.role === "relative";

  const [days, setDays] = useState(5);
  const [custom, setCustom] = useState(false);
  const [range, setRange] = useState({ from: "", to: "" });

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [demoBusy, setDemoBusy] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [tab, setTab] = useState("summary");
  const [generating, setGenerating] = useState(false);
  const [followedName, setFollowedName] = useState("");

  const extra = useMemo(() => (addictId ? { addict_id: addictId } : {}), [addictId]);

  // Nom de la personne suivie (vue proche)
  useEffect(() => {
    if (!addictId) return;
    api.get("/family/following")
      .then(({ data }) => {
        const f = data.find((x) => String(x.addict_id) === String(addictId));
        setFollowedName(f ? f.full_name : "");
      })
      .catch(() => {});
  }, [addictId]);

  // Liste des conversations selon le filtre
  useEffect(() => {
    if (custom && (!range.from || !range.to)) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    const params = custom
      ? { date_from: range.from, date_to: range.to, ...extra }
      : { days, ...extra };

    api.get("/history/sessions", { params })
      .then(({ data }) => {
        if (cancelled) return;
        setSessions(data);
        setSelectedId((prev) => (data.some((s) => s.id === prev) ? prev : data[0]?.id ?? null));
      })
      .catch((err) => !cancelled && setError(apiError(err, "Impossible de charger l'historique")))
      .finally(() => !cancelled && setLoading(false));

    return () => { cancelled = true; };
  }, [days, custom, range, extra, reloadKey]);

  // Détail de la conversation sélectionnée
  useEffect(() => {
    if (!selectedId) { setDetail(null); return; }
    let cancelled = false;
    setDetailLoading(true);
    api.get(`/history/sessions/${selectedId}`, { params: extra })
      .then(({ data }) => !cancelled && setDetail(data))
      .catch(() => !cancelled && setDetail(null))
      .finally(() => !cancelled && setDetailLoading(false));
    return () => { cancelled = true; };
  }, [selectedId, extra]);

  const generate = async (force = false) => {
    setGenerating(true);
    try {
      const { data } = await api.post(`/history/sessions/${selectedId}/summary`, null, { params: { force } });
      setDetail((d) => ({ ...d, summary: data }));
      setSessions((list) => list.map((s) => (s.id === selectedId ? { ...s, has_summary: true } : s)));
    } catch (err) {
      setError(apiError(err));
    } finally {
      setGenerating(false);
    }
  };

  const loadDemo = async () => {
    setDemoBusy(true);
    setError("");
    try {
      await api.post("/history/demo");
      setCustom(false);
      setDays(7);                     // les exemples vont jusqu'à il y a 5 jours
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setDemoBusy(false);
    }
  };

  const groups = useMemo(() => {
    const map = new Map();
    sessions.forEach((s) => {
      const key = new Date(s.started_at).toDateString();
      if (!map.has(key)) map.set(key, { label: dayLabel(s.started_at), items: [] });
      map.get(key).items.push(s);
    });
    return [...map.values()];
  }, [sessions]);

  const stats = useMemo(() => ({
    sessions: sessions.length,
    messages: sessions.reduce((a, s) => a + s.message_count, 0),
    activeDays: new Set(sessions.map((s) => new Date(s.started_at).toDateString())).size,
  }), [sessions]);

  const pickDays = (d) => { setCustom(false); setDays(d); };

  return (
    <div>
      {readOnly && (
        <Link to="/app/following" className="back-link"><ArrowLeft size={16} /> Retour au suivi</Link>
      )}

      <div className="page-head head-row">
        <div>
          <h1>{readOnly ? `Suivi de ${followedName || "…"}` : "Mon historique"}</h1>
          <p>{readOnly
            ? "Les conversations et résumés partagés avec toi."
            : "Retrouve tes échanges avec l'assistant et leurs résumés."}</p>
        </div>
        {readOnly && <span className="ro-badge"><Eye size={15} /> Lecture seule</span>}
      </div>

      {/* Filtres */}
      <div className="hist-filters">
        {FILTERS.map((f) => (
          <button key={f.days} className={`chip ${!custom && days === f.days ? "on" : ""}`}
                  onClick={() => pickDays(f.days)}>
            {f.label}
          </button>
        ))}
        <button className={`chip ${custom ? "on" : ""}`} onClick={() => setCustom(true)}>
          <CalendarDays size={15} /> Personnalisé
        </button>
        {custom && (
          <div className="date-range">
            <input type="date" value={range.from} max={range.to || undefined}
                   onChange={(e) => setRange({ ...range, from: e.target.value })} />
            <span>→</span>
            <input type="date" value={range.to} min={range.from || undefined}
                   onChange={(e) => setRange({ ...range, to: e.target.value })} />
          </div>
        )}
      </div>

      {error && <div className="banner err">{error}</div>}

      {/* Statistiques */}
      <div className="stats">
        <div className="stat glass"><div className="stat-icon"><MessageSquare size={20} /></div>
          <div><b>{stats.sessions}</b><span>Conversations</span></div></div>
        <div className="stat glass"><div className="stat-icon"><Layers size={20} /></div>
          <div><b>{stats.messages}</b><span>Messages échangés</span></div></div>
        <div className="stat glass"><div className="stat-icon"><Clock size={20} /></div>
          <div><b>{stats.activeDays}</b><span>Jours d'activité</span></div></div>
      </div>

      <div className="hist-grid">
        {/* Frise chronologique */}
        <div className="timeline">
          {loading ? (
            <div className="empty glass">Chargement…</div>
          ) : groups.length === 0 ? (
            <div className="empty glass">
              <MessageSquare size={34} />
              <p>Aucune conversation sur cette période.</p>
              {!readOnly && (
                <button className="btn-soft" style={{ marginTop: 16 }} disabled={demoBusy} onClick={loadDemo}>
                  <FlaskConical size={16} /> {demoBusy ? "Chargement…" : "Charger 4 conversations d'exemple"}
                </button>
              )}
            </div>
          ) : (
            groups.map((g) => (
              <div className="day-group" key={g.label + g.items[0].id}>
                <div className="day-label">{g.label}</div>
                {g.items.map((s) => (
                  <button key={s.id}
                          className={`session-card glass ${s.id === selectedId ? "selected" : ""}`}
                          onClick={() => { setSelectedId(s.id); setTab("summary"); }}>
                    <div className="session-top">
                      <b>{s.title} {s.is_demo && <span className="demo-tag">Exemple</span>}</b>
                      <span className="session-time">{formatTime(s.started_at)}</span>
                    </div>
                    <p>{s.preview || "…"}</p>
                    <div className="session-meta">
                      <span>{s.message_count} messages</span>
                      {s.has_summary && <span className="has-sum"><Sparkles size={12} /> Résumé</span>}
                    </div>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>

        {/* Détail */}
        <section className="detail glass">
          {!selectedId ? (
            <div className="empty"><Sparkles size={34} /><p>Sélectionne une conversation pour voir son résumé.</p></div>
          ) : detailLoading || !detail ? (
            <div className="empty">Chargement…</div>
          ) : (
            <>
              <div className="detail-head">
                <h2>{detail.title}</h2>
                <span>{formatFullDate(detail.started_at)} · {formatTime(detail.started_at)}</span>
              </div>

              <div className="tabs">
                <button className={tab === "summary" ? "on" : ""} onClick={() => setTab("summary")}>
                  <Sparkles size={16} /> Résumé
                </button>
                <button className={tab === "chat" ? "on" : ""} onClick={() => setTab("chat")}>
                  <MessageSquare size={16} /> Conversation
                </button>
              </div>

              {tab === "summary" ? (
                detail.summary ? (
                  <div className="summary-box">
                    <p className="summary-text">{detail.summary.content}</p>
                    {detail.summary.key_points?.length > 0 && (
                      <div className="points">
                        {detail.summary.key_points.map((p) => <span className="point" key={p}>{p}</span>)}
                      </div>
                    )}
                    {!readOnly && (
                      <button className="btn-soft" disabled={generating} onClick={() => generate(true)}>
                        <RefreshCw size={15} /> {generating ? "Mise à jour…" : "Régénérer le résumé"}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="empty">
                    <p>Pas encore de résumé pour cette conversation.</p>
                    {!readOnly && (
                      <button className="btn-solid" disabled={generating} onClick={() => generate(false)}
                              style={{ marginTop: 14 }}>
                        <Sparkles size={16} /> {generating ? "Génération…" : "Générer le résumé"}
                      </button>
                    )}
                  </div>
                )
              ) : (
                <div className="bubbles">
                  {detail.messages.map((m) => (
                    <div key={m.id} className={`bubble ${m.sender}`}>
                      <p>{m.content}</p>
                      <span>{formatTime(m.created_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}