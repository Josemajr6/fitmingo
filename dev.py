"""Local server: python3 dev.py, then open http://localhost:8765"""
import mimetypes
import os
import sys
from pathlib import Path
from socketserver import ThreadingMixIn
from wsgiref.simple_server import WSGIRequestHandler, WSGIServer, make_server

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
PORT = int(os.environ.get("PORT", "8765"))

env_file = ROOT / ".env"
if env_file.exists():
    for line in env_file.read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"'))
os.environ.setdefault("BASE_URL", f"http://localhost:{PORT}")

sys.path.insert(0, str(ROOT / "api"))
import index as backend  # noqa: E402

backend.LOCAL_MODE = True
HOSTS = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}


def app(environ, start_response):
    if environ.get("HTTP_HOST") not in HOSTS:
        start_response("403 Forbidden", [("Content-Type", "text/plain")])
        return [b"Local only"]
    path = environ.get("PATH_INFO", "/")
    if path.startswith("/api/"):
        return backend.app(environ, start_response)
    target = (PUBLIC / path.lstrip("/")).resolve()
    if target.is_dir():
        target = target / "index.html"
    if PUBLIC not in target.parents or not target.is_file():
        start_response("404 Not Found", [("Content-Type", "text/html; charset=utf-8")])
        return [(PUBLIC / "404.html").read_bytes()]
    data = target.read_bytes()
    kind = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
    start_response("200 OK", [("Content-Type", kind), ("Content-Length", str(len(data))), ("Cache-Control", "no-store")])
    return [data]


class Server(ThreadingMixIn, WSGIServer):
    daemon_threads = True
    request_queue_size = 64


class Quiet(WSGIRequestHandler):
    def log_message(self, *args):  # OAuth codes travel in URLs, so requests are never logged
        pass


if __name__ == "__main__":
    print(f"Fitmingo -> http://localhost:{PORT}", flush=True)
    make_server("127.0.0.1", PORT, app, Server, Quiet).serve_forever()
