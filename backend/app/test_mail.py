"""Usage (depuis le dossier backend) :
    python -m app.test_mail adresse.destinataire@gmail.com
"""
import sys

from dotenv import load_dotenv

load_dotenv()

from .services.mailer import send_invitation_email  # noqa: E402

if len(sys.argv) < 2:
    print(__doc__)
    sys.exit(1)

try:
    send_invitation_email(sys.argv[1], "Yasmine (test)", "Sœur")
    print(f" E-mail envoyé à {sys.argv[1]}")
except Exception as exc:
    print(f" Échec : {type(exc).__name__} — {exc}")