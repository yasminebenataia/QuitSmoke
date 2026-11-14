import logging
import os
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr
from html import escape
from urllib.parse import urlencode

logger = logging.getLogger("uvicorn.error")


def send_email(to: str, subject: str, html: str, text: str) -> None:
    """Envoie un e-mail via SMTP. Lève une exception si l'envoi échoue."""
    host = os.getenv("SMTP_HOST")
    user = os.getenv("SMTP_USER")
    password = (os.getenv("SMTP_PASSWORD") or "").replace(" ", "")
    port = int(os.getenv("SMTP_PORT", "587"))
    from_name = os.getenv("MAIL_FROM_NAME", "Oneness")

    if not (host and user and password):
        raise RuntimeError("SMTP non configuré : renseigne SMTP_HOST, SMTP_USER et SMTP_PASSWORD dans .env")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = formataddr((from_name, user))
    msg["To"] = to
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")

    context = ssl.create_default_context()
    if port == 465:
        with smtplib.SMTP_SSL(host, port, context=context, timeout=15) as server:
            server.login(user, password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=15) as server:
            server.starttls(context=context)
            server.login(user, password)
            server.send_message(msg)


def send_invitation_email(to: str, addict_name: str, relation: str) -> None:
    app_name = os.getenv("APP_NAME", "Oneness")
    front = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")

    # Le bouton principal ouvre l'INSCRIPTION (e-mail prérempli, rôle « proche »)
    register_url = f"{front}/register?" + urlencode({"email": to, "role": "relative", "invite": 1})
    # Lien secondaire pour ceux qui ont déjà un compte
    login_url = f"{front}/login?" + urlencode({"email": to, "invite": 1})

    rel = relation.lower()
    name = escape(addict_name)
    subject = f"{addict_name} t'invite à suivre son parcours sur {app_name}"

    text = (
        f"Bonjour,\n\n"
        f"{addict_name} t'invite à suivre son parcours pour arrêter de fumer, en tant que {rel}.\n\n"
        f"Inscris-toi avec cette adresse e-mail pour voir l'invitation et l'accepter :\n{register_url}\n\n"
        f"Tu as déjà un compte ? Connecte-toi ici :\n{login_url}\n\n"
        f"Si tu ne connais pas cette personne, ignore simplement ce message.\n\n"
        f"— L'équipe {app_name}"
    )

    html = f"""\
<div style="background:#F7F0E6;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
         style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;">
    <tr>
      <td style="background:#E8C4C4;background-image:linear-gradient(135deg,#E8C4C4,#C9B8E8);padding:28px;text-align:center;">
        <span style="font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:bold;color:#6B4A9E;">{escape(app_name)}</span>
      </td>
    </tr>
    <tr>
      <td style="padding:34px 30px;color:#3B2A4A;line-height:1.65;font-size:15px;">
        <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:24px;color:#6B4A9E;">
          Tu as reçu une invitation 💌
        </h1>
        <p style="margin:0 0 12px;">
          <b>{name}</b> t'invite à suivre son parcours pour arrêter de fumer, en tant que <b>{escape(rel)}</b>.
        </p>
        <p style="margin:0 0 26px;color:#7A6A88;">
          Ton soutien compte beaucoup. Inscris-toi avec cette adresse e-mail pour voir l'invitation et l'accepter.
        </p>
        <p style="text-align:center;margin:0 0 28px;">
          <a href="{escape(register_url)}"
             style="display:inline-block;background:#8E6BBF;color:#ffffff;text-decoration:none;
                    padding:14px 34px;border-radius:12px;font-weight:bold;font-size:15px;">
            Voir l'invitation
          </a>
        </p>
        <p style="margin:0;font-size:13px;color:#7A6A88;">
          Tu as déjà un compte ?
          <a href="{escape(login_url)}" style="color:#6B4A9E;font-weight:bold;">Connecte-toi ici</a>.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 30px;background:#faf6fb;color:#9a8aa8;font-size:12px;text-align:center;">
        Si tu ne connais pas cette personne, ignore simplement ce message.
      </td>
    </tr>
  </table>
</div>
"""
    send_email(to, subject, html, text)