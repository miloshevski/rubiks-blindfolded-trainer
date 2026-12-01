"""Security limits: test rejected requests without performing expensive solver work."""
import http.client
import json
import os
import sys
import tempfile
import threading
import unittest
from unittest.mock import Mock, patch
from urllib.parse import urlencode

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bld import api, practice, security, server


class InputLimits(unittest.TestCase):
    def test_memo_bounds_apply_before_cube_or_animation_work(self):
        for edges, corners in (("B" * 65, ""), ("", "B" * 65), (" " * 1025, "")):
            with patch.object(api, "scramble_state") as state, patch.object(api, "frames_for") as frames:
                with self.assertRaises(ValueError):
                    api.check_payload("R", edges, corners)
                state.assert_not_called()
                frames.assert_not_called()
        self.assertEqual(len(practice.normalize("b " * 64)), 64)

    def test_scramble_text_and_move_count_are_bounded(self):
        for text in (" " * 4097, "R " * 301):
            with self.assertRaises(ValueError):
                api._clean(text)
        self.assertEqual(len(api._clean("R " * 300).split()), 300)

    def test_random_search_expires_even_with_attempts_remaining(self):
        with patch.object(api.time, "monotonic", side_effect=[0, 3]), patch.object(api, "random_scramble") as draw:
            with self.assertRaises(ValueError):
                api.wanted_scramble({"edge_cycles": 0}, None)
            draw.assert_not_called()

    def test_hidden_source_maps_nul_and_symlink_escape_are_not_served(self):
        with tempfile.TemporaryDirectory() as root, tempfile.TemporaryDirectory() as outside:
            for name in (".env", "bundle.js.map", "index.html"):
                with open(os.path.join(root, name), "w") as f:
                    f.write("test")
            secret = os.path.join(outside, "secret.txt")
            with open(secret, "w") as f:
                f.write("secret")
            os.symlink(secret, os.path.join(root, "link.txt"))
            with patch.object(server, "DIST_DIR", root):
                for path in ("/.env", "/%2eenv", "/bundle.js.map", "/bad%00path", "/link.txt", "/..\\secret.txt"):
                    self.assertIsNone(server.static_file(path), path)
                self.assertIsNotNone(server.static_file("/index.html"))


class ComputeBudget(unittest.TestCase):
    def test_tokens_refill_and_concurrency_is_independent(self):
        now = [0]
        budget = security.ComputeBudget(rate=1, burst=2, concurrency=1, clock=lambda: now[0])
        self.assertTrue(budget.acquire())
        self.assertFalse(budget.acquire())
        budget.release()
        self.assertTrue(budget.acquire())
        budget.release()
        self.assertFalse(budget.acquire())
        now[0] = 1
        self.assertTrue(budget.acquire())
        budget.release()

    def test_connection_limit_rejects_before_spawning_threads(self):
        # A socket-free test of the thread admission guard, including failed starts.
        httpd = server.Server.__new__(server.Server)
        httpd.connections = threading.BoundedSemaphore(1)
        request = Mock()
        with patch.object(server.ThreadingHTTPServer, "process_request") as spawn, patch.object(httpd, "shutdown_request") as close:
            httpd.process_request(request, ("127.0.0.1", 1))
            spawn.assert_called_once()
            httpd.process_request(request, ("127.0.0.1", 2))
            close.assert_called_once_with(request)
        httpd.connections.release()
        with patch.object(server.ThreadingHTTPServer, "process_request", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                httpd.process_request(request, ("127.0.0.1", 3))
        self.assertTrue(httpd.connections.acquire(blocking=False))


class HttpSecurity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = server.Server(("127.0.0.1", 0), server.Handler)
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.thread.join(timeout=2)

    def request(self, path, headers=None, method="GET", body=None):
        conn = http.client.HTTPConnection(*self.httpd.server_address, timeout=5)
        try:
            conn.request(method, path, headers=headers or {}, body=body)
            response = conn.getresponse()
            return response.status, dict(response.getheaders()), response.read()
        finally:
            conn.close()

    def test_security_headers_on_success_redirect_error_and_unsupported_method(self):
        for path, method, expected in (("/api/algs", "GET", 200), ("/index.html", "GET", 301),
                                       ("/api/missing", "GET", 404), ("/api/algs", "TRACE", 405)):
            status, headers, body = self.request(path, method=method)
            self.assertEqual(status, expected)
            for name, value in security.SECURITY_HEADERS.items():
                self.assertEqual(headers[name], value)
            self.assertNotIn("Python", headers["Server"])
            self.assertNotIn(b"Traceback", body)
        self.assertEqual(headers["Allow"], "GET, HEAD")

    def test_cross_site_api_is_blocked_but_same_origin_and_cli_work(self):
        self.assertEqual(self.request("/api/algs", {"Sec-Fetch-Site": "cross-site"})[0], 403)
        for source in ("same-origin", "none"):
            self.assertEqual(self.request("/api/algs", {"Sec-Fetch-Site": source})[0], 200)
        self.assertEqual(self.request("/api/algs")[0], 200)

    def test_host_and_absolute_target_are_validated(self):
        for host in ("attacker.example", "3bld.xyz.attacker.example", "user@localhost", "localhost/path", "localhost:bad"):
            self.assertEqual(self.request("/api/algs", {"Host": host})[0], 400, host)
        self.assertEqual(self.request("http://localhost/api/algs")[0], 400)

    def test_request_url_query_count_and_duplicate_params_are_bounded(self):
        for path, expected in (("/api/cube?x=" + "a" * 8192, 414),
                               ("/api/cube?" + urlencode({str(i): "x" for i in range(17)}), 400),
                               ("/api/cube?seed=1&seed=2", 400)):
            with patch.dict(api.API, {"/api/cube": Mock(side_effect=AssertionError("must not run"))}):
                self.assertEqual(self.request(path)[0], expected)

    def test_ambiguous_framing_is_rejected(self):
        self.assertEqual(self.request("/api/algs", {"Transfer-Encoding": "chunked"})[0], 400)
        self.assertEqual(self.request("/api/algs", body=b"unexpected")[0], 400)

    def test_overload_returns_retry_after_and_does_not_trust_forwarded_ip(self):
        budget = security.ComputeBudget(burst=1, rate=0, concurrency=1)
        with patch.object(self.httpd, "compute_budget", budget), patch.dict(api.API, {"/api/cube": lambda first: {"ok": True}}):
            self.assertEqual(self.request("/api/cube")[0], 200)
            status, headers, _ = self.request("/api/cube", {"X-Forwarded-For": "203.0.113.5"})
            self.assertEqual(status, 429)
            self.assertEqual(headers["Retry-After"], "1")
            self.assertEqual(headers["Cache-Control"], "no-store")
            # Static API data remains available even when compute is exhausted.
            self.assertEqual(self.request("/api/algs")[0], 200)

    def test_slots_are_released_after_invalid_and_unexpected_errors(self):
        budget = security.ComputeBudget(concurrency=1)
        with patch.object(self.httpd, "compute_budget", budget):
            for error, expected in ((ValueError("bad request"), 400), (RuntimeError("private detail"), 500)):
                with patch.dict(api.API, {"/api/cube": Mock(side_effect=error)}):
                    status, _, body = self.request("/api/cube")
                    self.assertEqual(status, expected)
                    self.assertNotIn(b"private detail", body)
                self.assertTrue(budget.acquire())
                budget.release()

    def test_api_responses_do_not_get_stored_and_head_has_no_body(self):
        status, headers, body = self.request("/api/algs", method="HEAD")
        self.assertEqual(status, 200)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(body, b"")

    def test_oversized_memo_is_rejected_over_http(self):
        status, _, body = self.request("/api/check?" + urlencode({"scramble": "R", "edges": "B" * 65}))
        self.assertEqual(status, 400)
        self.assertIn("too long", json.loads(body)["error"])


    def test_training_endpoints_follow_the_same_security_limits(self):
        for endpoint in ('/api/memo-cube', '/api/memo-check'):
            self.assertIn(endpoint, security.COMPUTE_ENDPOINTS)
            self.assertEqual(self.request(endpoint, {"Sec-Fetch-Site": "cross-site"})[0], 403)
            with patch.object(self.httpd, 'compute_budget', security.ComputeBudget(burst=0)):
                self.assertEqual(self.request(endpoint)[0], 429)
        status, headers, body = self.request('/api/memo-cube?seed=1')
        self.assertEqual(status, 200)
        self.assertEqual(headers['Cache-Control'], 'no-store')
        self.assertNotIn('edge_memo', json.loads(body))
        status, _, body = self.request('/api/memo-check?scramble=R&edges=' + 'B' * 65)
        self.assertEqual(status, 400)
        self.assertIn('too long', json.loads(body)['error'])


if __name__ == "__main__":
    unittest.main()
