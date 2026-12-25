"""CsrfViewMiddleware.process_request in the port (#1212): a csrftoken cookie of the wrong format is replaced on every
request, and CommonMiddleware's APPEND_SLASH redirect, which sits outside it, carries neither the cookie nor its Vary.
No database needed (the engine is created but never connected):

    cd examples/api-django-to-fastapi-babybuddy/port && SECRET_KEY=rwa-test-secret python -m pytest tests
"""

import os
import unittest

os.environ.setdefault("SECRET_KEY", "rwa-test-secret")

from fastapi.responses import Response  # noqa: E402

from app import auth, main  # noqa: E402

SECRET = "rwaCsrfSecret0123456789abcdefghi"


class _Session:
    data = {}
    modified = False


def _req(method="GET", cookies=None):
    req = main.Req.__new__(main.Req)
    req.method = method
    req.cookies = dict(cookies or {})
    req.csrf_rotated = None
    req.session = _Session()
    return req


def _answer(req, append_slash=False):
    res = Response(status_code=301 if append_slash else 200)
    if append_slash:
        res.rwa_append_slash = True
    main._session_middleware_out(None, req, res)
    return res


class CsrfRotation(unittest.TestCase):
    def test_a_malformed_cookie_rotates_on_a_get_without_a_user(self):
        req = _req("GET", {"csrftoken": "abc.def.ghi"})
        auth.csrf_process_request(req)
        self.assertIsNotNone(req.csrf_rotated)
        res = _answer(req)
        cookies = res.headers.getlist("set-cookie")
        self.assertEqual(len(cookies), 1)
        self.assertTrue(cookies[0].startswith("csrftoken=%s;" % req.csrf_rotated))
        self.assertEqual(res.headers["vary"], "Cookie, Accept-Language, origin")

    def test_a_valid_or_missing_cookie_is_left_alone(self):
        for cookies in ({"csrftoken": SECRET}, {}):
            req = _req("POST", cookies)
            auth.csrf_process_request(req)
            self.assertIsNone(req.csrf_rotated, cookies)
            res = _answer(req)
            self.assertEqual(res.headers.getlist("set-cookie"), [], cookies)
            self.assertEqual(res.headers["vary"], "Accept-Language, Cookie, origin", cookies)

    def test_the_append_slash_redirect_sets_no_csrf_cookie_and_no_leading_vary(self):
        req = _req("GET", {"csrftoken": "abc.def.ghi"})
        auth.csrf_process_request(req)
        self.assertIsNotNone(req.csrf_rotated)
        res = _answer(req, append_slash=True)
        self.assertEqual(res.headers.getlist("set-cookie"), [])
        self.assertEqual(res.headers["vary"], "Accept-Language, Cookie, origin")
        self.assertNotIn("x-frame-options", res.headers)


if __name__ == "__main__":
    unittest.main()
