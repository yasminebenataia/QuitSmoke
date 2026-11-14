"""Usage (depuis le dossier backend) :
    python -m app.seed_demo ton.email@exemple.com
    python -m app.seed_demo ton.email@exemple.com --force   (efface et recrée les conversations)
"""
import sys
from datetime import datetime, timedelta

from . import models
from .database import Base, SessionLocal, engine
from .services.summarizer import generate_summary

DEMO = [
    (0, 9, 15, "Envie du matin", True, [
        ("user", "Bonjour, j'ai une grosse envie de fumer depuis le réveil."),
        ("assistant", "Merci de me le dire. Cette envie est normale et elle passe en quelques minutes. Qu'as-tu fait juste avant ?"),
        ("user", "J'ai préparé mon café, c'est là que je fumais d'habitude."),
        ("assistant", "Le café est un déclencheur classique. Essaie de boire ton café ailleurs que d'habitude, ou de marcher quelques minutes."),
        ("user", "D'accord, je vais essayer de sortir marcher un peu."),
    ]),
    (1, 21, 40, "Soirée difficile", True, [
        ("user", "Ce soir j'ai beaucoup de stress, j'ai failli craquer."),
        ("assistant", "Tu n'as pas craqué, et c'est déjà une victoire. Qu'est-ce qui t'a stressé aujourd'hui ?"),
        ("user", "Une dispute avec un collègue. J'avais envie de fumer pour me calmer."),
        ("assistant", "Respirer lentement pendant deux minutes peut aider. Veux-tu qu'on le fasse ensemble ?"),
        ("user", "Oui, ça m'a fait du bien. Merci."),
    ]),
    (2, 13, 5, "Pause café", False, [
        ("user", "À la pause, tout le monde fumait devant moi."),
        ("assistant", "C'est un moment délicat. Peux-tu proposer une autre activité à la pause ?"),
        ("user", "Je pourrais aller marcher avec une amie qui ne fume pas."),
        ("assistant", "Excellente idée, et ton entourage peut devenir un vrai soutien."),
    ]),
    (4, 18, 30, "Premier week-end", True, [
        ("user", "J'ai passé mon premier week-end complet sans fumer !"),
        ("assistant", "Bravo, c'est une étape importante. Comment te sens-tu ?"),
        ("user", "Fier, mais j'ai du mal à dormir et ma toux est moins forte."),
        ("assistant", "Le sommeil peut être perturbé les premiers jours, c'est temporaire. Ton souffle commence à s'améliorer."),
        ("user", "Je continue, mon objectif est de tenir 30 jours."),
    ]),
    (6, 8, 50, "Motivation", False, [
        ("user", "Je veux rester motivé, peux-tu me donner un objectif ?"),
        ("assistant", "Fixons un objectif par semaine. Cette semaine : tenir 7 jours d'affilée."),
        ("user", "Ça me va, je vais aussi noter mes réussites."),
    ]),
    (9, 22, 10, "Stress au travail", False, [
        ("user", "Beaucoup de stress au travail cette semaine, je pense à fumer."),
        ("assistant", "Quelles pauses peux-tu t'accorder pour relâcher la pression sans cigarette ?"),
        ("user", "Faire une courte marche, ou appeler ma sœur."),
        ("assistant", "Deux très bonnes solutions. N'hésite pas à les utiliser dès que l'envie monte."),
    ]),
    (14, 19, 0, "Premier échange", False, [
        ("assistant", "Bonjour ! Depuis quand fumes-tu ?"),
        ("user", "Depuis environ 8 ans."),
        ("assistant", "Combien de cigarettes par jour ?"),
        ("user", "Environ 10 par jour, surtout après les repas et le café."),
        ("assistant", "Merci. Avançons ensemble, étape par étape."),
    ]),
]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return
    email, force = sys.argv[1].lower(), "--force" in sys.argv

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        user = db.query(models.User).filter(models.User.email.ilike(email)).first()
        if not user:
            print(f"Aucun utilisateur avec l'e-mail {email}")
            return
        if user.role != "addict":
            print("Ce compte n'est pas un compte « fumeur ».")
            return

        existing = db.query(models.ChatSession).filter_by(user_id=user.id).count()
        if existing and not force:
            print(f"{existing} conversations existent déjà. Ajoute --force pour les remplacer.")
            return
        if existing:
            for s in db.query(models.ChatSession).filter_by(user_id=user.id).all():
                db.delete(s)
            db.commit()

        now = datetime.now()
        for offset, hour, minute, title, with_summary, msgs in DEMO:
            start = (now - timedelta(days=offset)).replace(hour=hour, minute=minute, second=0, microsecond=0)
            session = models.ChatSession(user_id=user.id, title=title, started_at=start)
            for i, (sender, content) in enumerate(msgs):
                session.messages.append(
                    models.Message(sender=sender, content=content, created_at=start + timedelta(minutes=i * 2))
                )
            if with_summary:
                text, points = generate_summary(session.messages)
                session.summary = models.Summary(content=text, key_points=points, created_at=start + timedelta(minutes=30))
            db.add(session)
        db.commit()
        print(f"{len(DEMO)} conversations de démonstration créées pour {user.full_name}.")
    finally:
        db.close()


if __name__ == "__main__":
    main()