"""Fitmingo backend: a tiny, stateless WSGI app (Python stdlib only).

It exists for one reason: the Hevy client secret must never reach the browser.
Nothing is stored here. A user's tokens live in HttpOnly cookies on their own
device, and workouts pass straight through without being logged.
"""
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request
from http.cookies import SimpleCookie

AUTHORIZE_URL = "https://hevy.com/oauth/authorize"
TOKEN_URL = "https://hevy.com/api/token"
API_URL = "https://api.hevyapp.com"
APP_URL = "fitmingo://auth"  # the iOS app
MAX_BODY = 200_000
THIRTY_DAYS = 30 * 24 * 3600

# Only dev.py turns this on. It lets you try the app with your own API key on
# localhost; a deployed server always ignores HEVY_API_KEY.
LOCAL_MODE = False


def env(name):
    return os.environ.get(name, "").strip()


def base_url():
    return env("BASE_URL").rstrip("/")


def configured():
    return bool(env("HEVY_CLIENT_ID") and env("HEVY_CLIENT_SECRET") and base_url())


def personal_key():
    return env("HEVY_API_KEY") if LOCAL_MODE else ""


class Upstream(Exception):
    def __init__(self, status, message=""):
        super().__init__(message)
        self.status = status
        self.message = message


def http(method, url, headers=None, body=None):
    headers = {"User-Agent": "fitmingo/1.0", "Accept": "application/json", **(headers or {})}
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            raw = res.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as err:
        message = ""
        try:
            message = str(json.loads(err.read()).get("error", ""))[:300]
        except Exception:
            pass
        raise Upstream(err.code, message)
    except (urllib.error.URLError, TimeoutError, ValueError, OSError):
        raise Upstream(502, "Hevy did not answer")


def token_request(params):
    params = {**params, "client_id": env("HEVY_CLIENT_ID"), "client_secret": env("HEVY_CLIENT_SECRET")}
    data = http(
        "POST",
        TOKEN_URL,
        {"Content-Type": "application/x-www-form-urlencoded"},
        urllib.parse.urlencode(params).encode(),
    )
    if not data.get("access_token") or not data.get("refresh_token"):
        raise Upstream(502, "Unexpected token response")
    return data


def cookie(name, value, max_age):
    secure = "" if LOCAL_MODE else "; Secure"
    return ("Set-Cookie", f"{name}={value}; Path=/; HttpOnly; SameSite=Lax; Max-Age={max_age}{secure}")


def token_cookies(data):
    q = lambda v: urllib.parse.quote(v, safe="")
    return [
        cookie("sc_at", q(data["access_token"]), max(60, int(data.get("expires_in", 3600)) - 60)),
        cookie("sc_rt", q(data["refresh_token"]), THIRTY_DAYS),
    ]


def clear_cookies():
    return [cookie(n, "", 0) for n in ("sc_at", "sc_rt", "sc_user", "sc_state", "sc_app")]


def read_cookies(environ):
    jar = SimpleCookie()
    try:
        jar.load(environ.get("HTTP_COOKIE", ""))
    except Exception:
        return {}
    return {k: urllib.parse.unquote(m.value) for k, m in jar.items()}


def seal(code, challenge):
    """Ties a Hevy code to the phone that asked for it, without storing anything here."""
    return hmac.new(env("HEVY_CLIENT_SECRET").encode(), f"app:{code}:{challenge}".encode(), hashlib.sha256).hexdigest()


def read_json(environ):
    length = int(environ.get("CONTENT_LENGTH") or 0)
    if not 0 < length <= MAX_BODY:
        raise ValueError("size")
    data = json.loads(environ["wsgi.input"].read(length))
    if not isinstance(data, dict):
        raise ValueError("shape")
    return data


def native(path, environ):
    """Sign-in for the iOS app. It keeps its own tokens in the Keychain and calls Hevy directly.

    Only the two steps that need the client secret happen here. No cookies are read or set.
    """
    try:
        data = read_json(environ)
        if path == "/api/app/token":
            code, verifier, mark = str(data["code"]), str(data["verifier"]), str(data["seal"])
            challenge = hashlib.sha256(verifier.encode()).hexdigest()
            if len(verifier) < 43 or not hmac.compare_digest(seal(code, challenge).encode(), mark.encode()):
                return 403, {"error": "bad_seal"}, []
            params = {"grant_type": "authorization_code", "code": code}
        else:
            params = {"grant_type": "refresh_token", "refresh_token": str(data["refresh_token"])}
    except (ValueError, KeyError, TypeError):
        return 400, {"error": "bad_json"}, []
    if not configured():
        return 503, {"error": "not_configured"}, []
    try:
        got = token_request(params)
    except Upstream as err:
        return (401, {"error": "signed_out"}, []) if err.status in (400, 401, 403) else (502, {"error": "upstream"}, [])
    return 200, {"access_token": got["access_token"], "refresh_token": got["refresh_token"],
                 "expires_in": int(got.get("expires_in", 3600)), "username": str(got.get("username") or "")[:60]}, []


def page_of(query):
    try:
        return max(1, min(100, int(query.get("page", ["1"])[0])))
    except ValueError:
        return 1


def same_origin(environ):
    """Reject cross-site writes. SameSite=Lax already blocks the cookies; this is the second lock."""
    origin = environ.get("HTTP_ORIGIN", "")
    if LOCAL_MODE:
        return origin == "http://" + environ.get("HTTP_HOST", "")
    return bool(base_url()) and origin == base_url()


def handle(environ):
    path = environ.get("PATH_INFO", "/").rstrip("/")
    method = environ.get("REQUEST_METHOD", "GET")
    query = urllib.parse.parse_qs(environ.get("QUERY_STRING", ""))
    cookies = read_cookies(environ)

    if path in ("/api/app/token", "/api/app/refresh") and method == "POST":
        return native(path, environ)

    if method == "POST" and not same_origin(environ):
        return 403, {"error": "bad_origin"}, []

    if path == "/api/session" and method == "GET":
        user = ""
        try:
            user = base64.urlsafe_b64decode(cookies.get("sc_user", "").encode()).decode()
        except Exception:
            pass
        return 200, {
            "connected": bool(personal_key() or cookies.get("sc_at") or cookies.get("sc_rt")),
            "configured": configured() or bool(personal_key()),
            "personalKey": bool(personal_key()),
            "username": user,
        }, []

    if path == "/api/login" and method == "GET":
        if not configured():
            return 302, None, [("Location", "/?error=not_configured")]
        state = secrets.token_urlsafe(24)
        challenge = query.get("challenge", [""])[0]
        if challenge and not (len(challenge) == 64 and all(c in "0123456789abcdef" for c in challenge)):
            return 400, {"error": "bad_challenge"}, []
        if challenge:
            state = "app." + state  # so an expired sign-in still goes back to the app
        params = {"client_id": env("HEVY_CLIENT_ID"), "redirect_uri": base_url() + "/api/callback", "state": state}
        return 302, None, [
            ("Location", AUTHORIZE_URL + "?" + urllib.parse.urlencode(params)),
            cookie("sc_state", state, 1800),
            cookie("sc_app", challenge, 1800 if challenge else 0),
        ]

    if path == "/api/callback" and method == "GET":
        done = [cookie("sc_state", "", 0), cookie("sc_app", "", 0)]
        challenge = cookies.get("sc_app", "")
        state, saved = query.get("state", [""])[0], cookies.get("sc_state", "")
        fail = (APP_URL if challenge or state.startswith("app.") else "/") + "?error="
        if not saved or not hmac.compare_digest(state.encode(), saved.encode()):
            return 302, None, [("Location", fail + "state"), *done]
        if query.get("error") or not query.get("code"):
            return 302, None, [("Location", fail + "denied"), *done]
        if challenge:
            code = query["code"][0]
            return 302, None, [("Location", APP_URL + "?" + urllib.parse.urlencode({"code": code, "seal": seal(code, challenge)})), *done]
        try:
            data = token_request({"grant_type": "authorization_code", "code": query["code"][0]})
        except Upstream:
            return 302, None, [("Location", "/?error=token"), *done]
        user = base64.urlsafe_b64encode(str(data.get("username") or "")[:60].encode()).decode()
        return 302, None, [("Location", "/?connected=1"), *done, cookie("sc_user", user, THIRTY_DAYS)] + token_cookies(data)

    if path == "/api/refresh" and method == "POST":
        if personal_key():
            return 200, {"ok": True}, []
        if not cookies.get("sc_rt"):
            return 401, {"error": "signed_out"}, clear_cookies()
        try:
            data = token_request({"grant_type": "refresh_token", "refresh_token": cookies["sc_rt"]})
        except Upstream as err:
            if err.status in (400, 401, 403):
                return 401, {"error": "signed_out"}, clear_cookies()
            return 502, {"error": "upstream"}, []
        return 200, {"ok": True}, token_cookies(data)

    if path == "/api/logout" and method == "POST":
        return 200, {"ok": True}, clear_cookies()

    if path in ("/api/workouts", "/api/routines", "/api/exercise_templates", "/api/user"):
        if personal_key():
            auth = {"api-key": personal_key()}
        elif cookies.get("sc_at"):
            auth = {"Authorization": "Bearer " + cookies["sc_at"]}
        else:
            return 401, {"error": "token_expired"}, []
        resource = path.rsplit("/", 1)[1]
        try:
            item = query.get("id", [""])[0]  # one workout to read or change, or one routine to change
            if item and (resource not in ("workouts", "routines") or not re.fullmatch(r"[A-Za-z0-9-]{1,64}", item)):
                return 400, {"error": "bad_id"}, []
            if resource == "user":  # only this one fact leaves the profile: does the person pay for Hevy Pro?
                if method != "GET":
                    return 404, {"error": "not_found"}, []
                got = http("GET", f"{API_URL}/v1/user/info", auth)
                return 200, {"is_pro": (got.get("data") or got).get("is_pro")}, []
            if method == "GET":
                if item:
                    return 200, http("GET", f"{API_URL}/v1/{resource}/{item}", auth), []
                size = 100 if resource == "exercise_templates" else 10
                url = f"{API_URL}/v1/{resource}?page={page_of(query)}&pageSize={size}"
                return 200, http("GET", url, auth), []
            if method == "POST" and resource in ("workouts", "routines"):
                try:
                    length = int(environ.get("CONTENT_LENGTH") or 0)
                    if not 0 < length <= MAX_BODY:
                        return 413, {"error": "bad_size"}, []
                    payload = json.loads(environ["wsgi.input"].read(length))
                    body = json.dumps({resource[:-1]: payload[resource[:-1]]}).encode()
                except (ValueError, KeyError, TypeError):
                    return 400, {"error": "bad_json"}, []
                headers = {**auth, "Content-Type": "application/json"}
                if item:
                    return 200, http("PUT", f"{API_URL}/v1/{resource}/{item}", headers, body), []
                return 201, http("POST", f"{API_URL}/v1/{resource}", headers, body), []
        except Upstream as err:
            if err.status == 401:
                return 401, {"error": "token_expired"}, []
            status = err.status if err.status in (400, 403, 404, 429) else 502
            return status, {"error": "hevy", "message": err.message}, []

    return 404, {"error": "not_found"}, []


REASONS = {200: "OK", 201: "Created", 302: "Found", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden",
           404: "Not Found", 413: "Payload Too Large", 429: "Too Many Requests", 502: "Bad Gateway", 503: "Service Unavailable"}


def app(environ, start_response):
    status, data, headers = handle(environ)
    body = b"" if data is None else json.dumps(data).encode()
    start_response(f"{status} {REASONS.get(status, 'Error')}", [
        ("Content-Type", "application/json; charset=utf-8"),
        ("Content-Length", str(len(body))),
        ("Cache-Control", "no-store"),
        ("X-Content-Type-Options", "nosniff"),
        *headers,
    ])
    return [body]
