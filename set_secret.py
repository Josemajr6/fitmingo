"""macOS helper: moves the Hevy client secret from the clipboard to .env without showing it."""
import re
import subprocess
from pathlib import Path

env = Path(__file__).resolve().parent / ".env"
secret = subprocess.run(["pbpaste"], capture_output=True, text=True).stdout.strip()
text = env.read_text()
client_id = re.search(r"^HEVY_CLIENT_ID=(.*)$", text, re.M).group(1).strip()
if not re.fullmatch(r"[A-Za-z0-9_\-.~+/=]{16,300}", secret) or secret == client_id:
    raise SystemExit("El portapapeles no contiene el Client Secret. Cópialo en Hevy y repite.")
env.write_text(re.sub(r"^HEVY_CLIENT_SECRET=.*$", lambda _: "HEVY_CLIENT_SECRET=" + secret, text, flags=re.M))
env.chmod(0o600)
subprocess.run(["pbcopy"], input="", text=True)
print("Secreto guardado en .env. Portapapeles vaciado.")
