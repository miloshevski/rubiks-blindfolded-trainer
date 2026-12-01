"""Small, process-wide resource limits; the public HTTPS proxy adds per-client limits."""
import threading
import time

# The cube animation needs dynamic CSS. Scripts have no inline/eval exception.
# Fonts and the existing GoatCounter integration are the only external resources.
CONTENT_SECURITY_POLICY = "; ".join((
    "default-src 'self'",
    "script-src 'self' https://gc.zgo.at",
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://miloshevski.goatcounter.com",
    "connect-src 'self' https://miloshevski.goatcounter.com",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
))
SECURITY_HEADERS = {
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Resource-Policy": "same-origin",
}

MAX_TARGET_BYTES = 8192
MAX_QUERY_FIELDS = 16
MAX_BODY_BYTES = 10_000
SOCKET_TIMEOUT = 10
MAX_CONNECTIONS = 32
COMPUTE_ENDPOINTS = frozenset(("/api/cube", "/api/check", "/api/demo", "/api/memo-check", "/api/memo-cube"))


class ComputeBudget:
    """Bound both sustained work and simultaneous solvers without an unbounded IP map.

    This deliberately uses no forwarded headers: only a configured reverse proxy can
    authenticate the client IP. Even a distributed client cannot bypass this budget.
    """
    def __init__(self, rate=5, burst=20, concurrency=2, clock=time.monotonic):
        self.rate, self.burst, self.clock = rate, burst, clock
        self.tokens = float(burst)
        self.updated = clock()
        self.lock = threading.Lock()
        self.slots = threading.BoundedSemaphore(concurrency)

    def acquire(self):
        with self.lock:
            now = self.clock()
            self.tokens = min(self.burst, self.tokens + (now - self.updated) * self.rate)
            self.updated = now
            if self.tokens < 1 or not self.slots.acquire(blocking=False):
                return False
            self.tokens -= 1
            return True

    def release(self):
        self.slots.release()
