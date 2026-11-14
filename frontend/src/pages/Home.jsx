import { Link } from "react-router-dom";
import { Wind, MessageCircleHeart, History, Users, ArrowRight } from "lucide-react";
import BackgroundSlider from "../components/BackgroundSlider";
import "./Home.css";

// Défilent l'une après l'autre en arrière-plan (hero2 → hero5)
const HOME_IMAGES = [
  "/images/hero3.jpg",
  "/images/hero4.jpg",
  "/images/hero2.png",
  "/images/hero5.png",
];

const FEATURES = [
  { icon: <MessageCircleHeart />, title: "Un assistant à l'écoute", text: "Un accompagnement personnalisé, à tout moment, sans jugement." },
  { icon: <History />, title: "Historique & résumés", text: "Retrouve tes échanges des derniers jours et leur résumé." },
  { icon: <Users />, title: "Soutien de tes proches", text: "Invite ta famille à suivre ta progression avec bienveillance." },
  { icon: <Wind />, title: "Respire mieux", text: "Chaque jour sans cigarette est une victoire à célébrer." },
];

const ENCOURAGEMENTS = [
  { img: "/images/hero9.jpeg", title: "Un jour à la fois", text: "Chaque jour sans cigarette est une victoire." },
  { img: "/images/hero7.jpg", title: "Tu es plus fort(e)", text: "Ton envie passe. Ta détermination reste." },
  { img: "/images/hero8.png", title: "Respire", text: "Ton corps commence à te remercier dès aujourd'hui." },
  { img: "/images/hero6.jpg", title: "Tu n'es pas seul(e)", text: "Ceux qui t'aiment avancent avec toi." },
];

export default function Home() {
  return (
    <div className="home">
      <BackgroundSlider images={HOME_IMAGES} />

      <nav className="nav">
        <div className="logo"><Wind size={22} /> <span>Oneness</span></div>
        <div className="nav-actions">
          <Link to="/login" className="link-elegant">Sign in</Link>
          <Link to="/register" className="link-elegant">Sign up</Link>
        </div>
      </nav>

      <header className="hero">
        <p className="eyebrow">Ton compagnon pour arrêter de fumer</p>
        <h1>Chaque respiration<br />est un nouveau départ</h1>
        <p className="hero-text">
          Un assistant intelligent, bienveillant et disponible 24h/24 pour t'aider
          à te libérer de la cigarette, avec le soutien de ceux qui t'aiment.
        </p>
        <div className="hero-cta">
          
          
        </div>
      </header>

      <section id="features" className="section">
        <h2>Tout pour t'accompagner</h2>
        <div className="cards">
          {FEATURES.map((f) => (
            <div className="card" key={f.title}>
              <div className="card-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Tu peux y arriver</h2>
        <p className="section-sub">Quelques mots pour t'accompagner, chaque jour.</p>
        <div className="gallery">
          {ENCOURAGEMENTS.map((e) => (
            <figure className="photo-card" key={e.title}>
              <img src={e.img} alt={e.title} />
              <figcaption className="photo-caption">
                <h3>{e.title}</h3>
                <p>{e.text}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="final-cta">
        <h2>Ton premier pas commence ici</h2>
        <Link to="/register" className="cta-link">
          Sign up <ArrowRight size={20} />
        </Link>
      </section>

      <footer className="footer">© 2026 Respire — Projet académique</footer>
    </div>
  );
}