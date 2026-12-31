"""Backend tests against a fake Hevy: python3 -m unittest tests/server_test.py"""
import io, json, os, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "api"))
import index as api

SITE = "https://fitmingo.example"


class ServerTest(unittest.TestCase):
    def setUp(self):
        os.environ.update(HEVY_CLIENT_ID="cid", HEVY_CLIENT_SECRET="s3cret", BASE_URL=SITE, HEVY_API_KEY="must-be-ignored")
        self.calls = []
        self.reply = lambda method, url: {}
        def fake(method, url, headers=None, body=None):
            self.calls.append((method, url, headers, body))
            return self.reply(method, url)
        self.real, api.http = api.http, fake

    def tearDown(self):
        api.http = self.real

    def req(self, method, path, query="", cookie="", body=b"", origin=SITE):
        env = {"REQUEST_METHOD": method, "PATH_INFO": path, "QUERY_STRING": query, "HTTP_COOKIE": cookie,
               "HTTP_ORIGIN": origin, "CONTENT_LENGTH": str(len(body)), "wsgi.input": io.BytesIO(body)}
        out = {}
        raw = b"".join(api.app(env, lambda status, headers: out.update(status=int(status[:3]), headers=headers)))
        cookies = [v for k, v in out["headers"] if k == "Set-Cookie"]
        return out["status"], (json.loads(raw) if raw else None), dict(out["headers"]).get("Location"), cookies

    def tokens(self, *_):
        return {"access_token": "AT/1", "refresh_token": "RT=2", "expires_in": 3600, "username": "ñandú"}

    def test_login_then_callback(self):
        status, _, location, cookies = self.req("GET", "/api/login")
        self.assertEqual(status, 302)
        self.assertTrue(location.startswith("https://hevy.com/oauth/authorize?client_id=cid&redirect_uri=https%3A%2F%2Ffitmingo.example%2Fapi%2Fcallback&state="))
        self.assertNotIn("s3cret", location)
        state = cookies[0].split(";")[0]
        self.reply = self.tokens
        status, _, location, cookies = self.req("GET", "/api/callback", "code=C&state=" + state.split("=", 1)[1], state)
        self.assertEqual(location, "/?connected=1")
        for c in cookies:
            self.assertIn("HttpOnly", c); self.assertIn("Secure", c); self.assertIn("SameSite=Lax", c)
        jar = "; ".join(c.split(";")[0] for c in cookies)
        _, session, _, _ = self.req("GET", "/api/session", cookie=jar)
        self.assertEqual((session["connected"], session["username"], session["personalKey"]), (True, "ñandú", False))
        self.req("GET", "/api/workouts", "page=2", jar)
        self.assertEqual(self.calls[-1][1], "https://api.hevyapp.com/v1/workouts?page=2&pageSize=10")
        self.assertEqual(self.calls[-1][2]["Authorization"], "Bearer AT/1")

    def test_wrong_state_is_rejected(self):
        for q, c in (("code=C&state=x", "sc_state=y"), ("code=C", ""), ("code=C&state=", "sc_state=")):
            self.assertEqual(self.req("GET", "/api/callback", q, c)[2], "/?error=state")
        self.assertEqual(self.calls, [])

    def test_app_sign_in_is_bound_to_the_phone(self):
        import hashlib, urllib.parse
        verifier = "v" * 43; challenge = hashlib.sha256(verifier.encode()).hexdigest()
        _, _, _, cookies = self.req("GET", "/api/login", "challenge=" + challenge)
        jar = "; ".join(c.split(";")[0] for c in cookies); state = cookies[0].split(";")[0].split("=", 1)[1]
        _, _, location, cookies = self.req("GET", "/api/callback", "code=C&state=" + state, jar)
        self.assertTrue(location.startswith("fitmingo://auth?code=C&seal=")); self.assertEqual(self.calls, [])
        self.assertFalse(any(c.startswith("sc_at") for c in cookies))
        mark = urllib.parse.parse_qs(location.split("?")[1])["seal"][0]; self.reply = self.tokens
        send = lambda **k: self.req("POST", "/api/app/token", body=json.dumps(k).encode(), origin="")
        self.assertEqual(send(code="C", verifier="w" * 43, seal=mark)[0], 403)
        self.assertEqual(send(code="D", verifier=verifier, seal=mark)[0], 403); self.assertEqual(self.calls, [])
        status, data, _, cookies = send(code="C", verifier=verifier, seal=mark)
        self.assertEqual((status, data["access_token"], data["username"], cookies), (200, "AT/1", "ñandú", []))
        self.assertEqual(self.req("GET", "/api/callback", "error=access_denied&state=" + state, jar)[2], "fitmingo://auth?error=denied")
        self.assertEqual(self.req("GET", "/api/login", "challenge=evil")[0], 400)

    def test_app_refresh(self):
        self.reply = self.tokens
        status, data, _, _ = self.req("POST", "/api/app/refresh", body=b'{"refresh_token":"old"}', origin="")
        self.assertEqual((status, data["refresh_token"]), (200, "RT=2")); self.assertIn(b"refresh_token=old", self.calls[-1][3])
        self.assertEqual(self.req("POST", "/api/app/refresh", body=b"[]", origin="")[0], 400)

    def test_refresh_rotates_and_revocation_signs_out(self):
        self.reply = self.tokens
        status, _, _, cookies = self.req("POST", "/api/refresh", cookie="sc_rt=old", body=b"{}")
        self.assertEqual(status, 200); self.assertIn("sc_rt=RT%3D2", cookies[1])
        def dead(*_): raise api.Upstream(400)
        self.reply = dead
        status, _, _, cookies = self.req("POST", "/api/refresh", cookie="sc_rt=old", body=b"{}")
        self.assertEqual(status, 401); self.assertTrue(all("Max-Age=0" in c for c in cookies))
        def down(*_): raise api.Upstream(502)
        self.reply = down
        status, _, _, cookies = self.req("POST", "/api/refresh", cookie="sc_rt=old", body=b"{}")
        self.assertEqual((status, cookies), (502, []))

    def test_writes(self):
        body = json.dumps({"workout": {"title": "x"}, "extra": 1}).encode()
        self.assertEqual(self.req("POST", "/api/workouts", cookie="sc_at=A", body=body, origin="https://evil.example")[0], 403)
        self.assertEqual(self.req("POST", "/api/workouts", cookie="sc_at=A", body=b"nope")[0], 400)
        self.assertEqual(self.req("POST", "/api/workouts", body=body)[0], 401)
        self.assertEqual(self.calls, [])
        self.assertEqual(self.req("POST", "/api/workouts", cookie="sc_at=A", body=body)[0], 201)
        self.assertEqual(json.loads(self.calls[0][3]), {"workout": {"title": "x"}})
        self.assertEqual(self.req("POST", "/api/routines", cookie="sc_at=A", body=body)[0], 400)  # a workout is not a routine

    def test_deployed_server_ignores_personal_key(self):
        self.assertEqual(self.req("GET", "/api/workouts")[0], 401)

    def test_routines_and_catalogue(self):
        ok = "sc_at=tok"
        self.assertEqual(self.req("POST", "/api/routines", cookie=ok, body=b'{"routine":{"title":"A"}}')[0], 201)
        self.assertEqual(self.calls[-1][:2], ("POST", api.API_URL + "/v1/routines"))
        self.assertEqual(self.req("POST", "/api/routines", "id=ab-12", ok, b'{"routine":{"title":"A"},"extra":1}')[0], 200)
        method, url, _, body = self.calls[-1]
        self.assertEqual((method, url, json.loads(body)), ("PUT", api.API_URL + "/v1/routines/ab-12", {"routine": {"title": "A"}}))
        count = len(self.calls)
        for path, query in (("/api/routines", "id=../me"), ("/api/workouts", "id=a/b")):
            self.assertEqual(self.req("POST", path, query, ok, b'{"routine":{},"workout":{}}')[0], 400)
        self.assertEqual(self.req("POST", "/api/routines", cookie=ok, body=b'{"routine":{}}', origin="https://evil.example")[0], 403)
        self.assertEqual(self.req("POST", "/api/exercise_templates", cookie=ok, body=b'{}')[0], 404)
        self.assertEqual(len(self.calls), count)
        self.assertEqual(self.req("GET", "/api/exercise_templates", "id=ab", ok)[0], 400)
        self.assertEqual(len(self.calls), count)
        self.assertEqual(self.req("GET", "/api/workouts", "id=ab-12", ok)[0], 200)
        self.assertEqual(self.calls[-1][:2], ("GET", api.API_URL + "/v1/workouts/ab-12"))
        self.assertEqual(self.req("POST", "/api/workouts", "id=ab-12", ok, b'{"workout":{"title":"A"}}')[0], 200)
        self.assertEqual(self.calls[-1][:2], ("PUT", api.API_URL + "/v1/workouts/ab-12"))
        self.assertEqual(self.req("GET", "/api/user", "", ok)[0], 200)
        self.assertEqual(self.calls[-1][:2], ("GET", api.API_URL + "/v1/user/info"))
        self.assertEqual(self.req("POST", "/api/user", "", ok, b'{}')[0], 404)
        self.assertEqual(self.req("GET", "/api/exercise_templates", "page=2", ok)[0], 200)
        self.assertEqual(self.calls[-1][1], api.API_URL + "/v1/exercise_templates?page=2&pageSize=100")

if __name__ == "__main__":
    unittest.main()
