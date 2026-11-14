"""4 conversations d'exemple (avec résumés rédigés) pour tester l'application."""

DEMO_SESSIONS = [
    {
        "days_ago": 0,
        "hour": 9, "minute": 15,
        "title": "Une envie du matin",
        "messages": [
            ("user", "Bonjour, j'ai une grosse envie de fumer depuis ce matin."),
            ("assistant", "Merci de me le dire, c'est déjà un pas important. Cette envie dure rarement plus de quelques minutes. Qu'est-ce qui s'est passé juste avant ?"),
            ("user", "J'ai préparé mon café, c'est là que je fumais d'habitude."),
            ("assistant", "Le café est un déclencheur très courant. Essaie de le boire ailleurs que d'habitude, ou de marcher dix minutes pendant que l'envie passe."),
            ("user", "D'accord, je vais sortir marcher un peu. Ça m'aide de savoir que ça va passer."),
            ("assistant", "Exactement. Tu as déjà fait le plus dur en m'en parlant. Reviens me dire comment ça s'est passé."),
        ],
        "summary": "Forte envie de fumer au réveil, liée au rituel du café. L'assistant a proposé de changer de lieu et de marcher quelques minutes. La personne a décidé d'aller marcher et se sent rassurée de savoir que l'envie finit par passer.",
        "key_points": ["Déclencheur : café du matin", "Marche de 10 minutes", "Plan d'action choisi"],
    },
    {
        "days_ago": 1,
        "hour": 21, "minute": 40,
        "title": "Soirée stressante",
        "messages": [
            ("user", "Ce soir j'ai beaucoup de stress, j'ai failli craquer."),
            ("assistant", "Tu n'as pas craqué, et c'est déjà une victoire. Qu'est-ce qui t'a stressé aujourd'hui ?"),
            ("user", "Une dispute avec un collègue. J'avais envie de fumer pour me calmer."),
            ("assistant", "Le stress réveille souvent l'envie. Respirer lentement pendant deux minutes peut aider. Veux-tu qu'on le fasse ensemble ?"),
            ("user", "Oui, ça m'a fait du bien. Merci."),
            ("assistant", "Bravo. Tu sais maintenant qu'une autre solution existe pour te calmer."),
        ],
        "summary": "Soirée difficile après une dispute au travail, avec une envie de fumer pour se calmer. L'assistant a guidé un exercice de respiration de deux minutes, qui a apaisé la personne. Aucune cigarette n'a été fumée.",
        "key_points": ["Stress au travail", "Exercice de respiration", "Aucune cigarette fumée"],
    },
    {
        "days_ago": 3,
        "hour": 13, "minute": 5,
        "title": "Pause avec les collègues",
        "messages": [
            ("user", "À la pause, tout le monde fumait devant moi, c'était dur."),
            ("assistant", "C'est un moment délicat, surtout quand c'est un rituel collectif. Peux-tu proposer une autre activité pendant la pause ?"),
            ("user", "Je pourrais aller marcher avec une collègue qui ne fume pas."),
            ("assistant", "Excellente idée. Et tu peux dire à ton entourage que tu arrêtes : beaucoup de gens respectent et encouragent."),
            ("user", "Je vais en parler à mon équipe demain."),
        ],
        "summary": "Pause de travail difficile, car les collègues fumaient à côté. La personne a imaginé une pause alternative (marcher avec une collègue non fumeuse) et prévoit d'informer son équipe de sa décision d'arrêter.",
        "key_points": ["Pression sociale", "Pause alternative", "Soutien de l'entourage"],
    },
    {
        "days_ago": 5,
        "hour": 18, "minute": 30,
        "title": "Premier week-end sans fumer",
        "messages": [
            ("user", "J'ai passé mon premier week-end complet sans fumer !"),
            ("assistant", "Bravo, c'est une vraie étape. Comment te sens-tu ?"),
            ("user", "Fier, mais je dors moins bien et ma toux est moins forte."),
            ("assistant", "Le sommeil peut être perturbé les premiers jours, c'est fréquent et temporaire. Une toux qui diminue est un bon signe."),
            ("user", "Je continue, mon objectif est de tenir 30 jours."),
            ("assistant", "Un objectif clair aide beaucoup. On avance jour après jour, et je reste là pour t'accompagner."),
        ],
        "summary": "Premier week-end complet sans cigarette, vécu avec fierté. Le sommeil est un peu perturbé, mais la toux diminue. La personne se fixe un objectif de 30 jours et l'assistant l'encourage à avancer jour après jour.",
        "key_points": ["Premier week-end réussi", "Sommeil perturbé (temporaire)", "Objectif : 30 jours"],
    },
]