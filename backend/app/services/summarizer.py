THEMES = {
    "Envies de fumer": ["envie", "craving", "tenté", "tentation", "rechute", "fumé"],
    "Stress et émotions": ["stress", "anxi", "nerv", "triste", "angoiss", "colère"],
    "Habitudes quotidiennes": ["café", "repas", "pause", "soirée", "matin", "voiture"],
    "Activité physique": ["sport", "marche", "course", "courir", "gym"],
    "Santé et souffle": ["souffle", "toux", "santé", "respir"],
    "Entourage": ["famille", "ami", "père", "mère", "soeur", "sœur", "frère", "collègue"],
    "Motivation": ["motiv", "objectif", "réussi", "fier", "fière", "jours sans"],
    "Sommeil": ["dormir", "sommeil", "nuit", "insomnie"],
}


def _truncate(text: str, n: int = 120) -> str:
    return text if len(text) <= n else text[: n - 1] + "…"


def generate_summary(messages) -> tuple[str, list[str]]:
    """Retourne (texte du résumé, liste de points clés).

    >>> À remplacer par un appel à ton LLM pour des résumés plus riches.
    """
    user_msgs = [m.content for m in messages if m.sender == "user"]
    text_user = " ".join(user_msgs).lower()

    themes = [
        name for name, words in THEMES.items()
        if any(w in text_user for w in words)
    ]

    content = f"Échange de {len(messages)} messages."
    if themes:
        content += f" Thèmes abordés : {', '.join(t.lower() for t in themes)}."
    else:
        content += " Conversation générale, sans thème marquant."
    if user_msgs:
        content += f" Dernier message : « {_truncate(user_msgs[-1])} »"

    return content, (themes[:5] or ["Échange général"])