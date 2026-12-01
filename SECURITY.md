# Public hosting

The Python application is a loopback backend, not a public-facing HTTP or TLS server.
Publish through an HTTPS reverse proxy. Python's `http.server` only provides basic
security checks: https://docs.python.org/3/library/http.server.html.

## Before the first public deployment

1. Build with Node 24: `npm ci --prefix web`, `npm audit --prefix web --audit-level=high`,
   `npm test --prefix web`, and `npm run build --prefix web`. Run
   `python3 -m unittest discover -s tests -q` with a supported, patched Python.
2. Configure the reverse proxy using [the nginx example](deploy/nginx.conf.example).
   Set the actual hostname, provision a valid certificate, and run `nginx -t` before
   reloading. Keep certificate renewal enabled. The example redirects HTTP to HTTPS,
   sends HSTS over HTTPS, limits API requests per IP and client connections, and
   buffers requests with read/write timeouts. It forwards all responses through
   Python so application security headers are retained. Do not enable proxy caching
   for solver/check responses.
3. Run Python as a dedicated unprivileged account using
   [the systemd example](deploy/bld.service.example). The backend binds only to
   `127.0.0.1`. Allow public access only to the proxy's ports 80/443; keep SSH
   restricted to your administration access. The app needs no writable database
   or user-file directory. Its source and bundle should be read-only to the service
   account; the deployment account owns updates.
4. If changing the domain, update `SITE_URL` in the service and nginx hostnames.
   Accepted Host names are that hostname, its www alias, and loopback development
   names. Forwarded client-IP headers are never trusted by Python. If another proxy
   such as a CDN sits in front of nginx, configure trusted real-IP networks explicitly
   before using its headers for per-IP limits; do not trust arbitrary X-Forwarded-For.
5. Check the public HTTPS home page, solver, recall check, tutorial, timer, color
   settings and camera scan. Verify headers on pages, API responses and errors.
   Verify HTTP redirects to HTTPS and port 8010 cannot be reached externally.
   The camera requires HTTPS outside localhost and still asks for permission.

These files are templates and are not installed by `deploy.sh`. Applying them is
an infrastructure change; no public service is modified by the source changes.

## Protections in the application

- CSP limits scripts to the app and the existing `gc.zgo.at` counter; it denies inline
  scripts, eval, frames, plugins, inline event handlers and injected base URLs.
  Google Fonts and the existing GoatCounter collection hostname are explicitly
  allowed. Inline CSS remains allowed for dynamic cube/sticker rendering and the
  built-in error page. Updating analytics or font providers requires reviewing CSP.
- Security headers deny embedding and MIME sniffing, restrict referrers and device
  permissions, and limit resource sharing. Camera is allowed only for this site;
  microphone, geolocation, payment and USB access are disabled.
- API responses use `no-store`. Cross-site browser API requests are rejected using
  Fetch Metadata. This complements rate limits; it is not authentication, and
  non-browser clients can forge that header.
- Request URLs are limited to 8 KiB, API queries to 16 distinct parameters, scrambles
  to 300 moves / 4096 characters, and each typed memo to 64 targets / 1024 characters.
  Random scramble searches have a two-second budget as well as an attempt limit.
- The process accepts at most 32 connection handlers with 10-second socket timeouts.
  Solver endpoints share a token bucket (5 requests/second, burst 20) and two compute
  slots. Overload returns 429 with Retry-After. These are process-wide limits;
  nginx supplies independent per-client limits. Exhausted connection slots are closed.
- Dotfiles, source maps, traversal outside the build directory and invalid paths
  cannot be served. HTTP errors and unexpected API errors do not disclose tracebacks
  or Python versions. Public server logs should not record scramble/memo queries.

## Maintenance and limits

CI checks the lockfile against npm's advisory database and tests the request guards.
Keep Python, Node, nginx, the OS and locked frontend dependencies patched. Dependency
audits find known advisories; they do not prove the app is free of vulnerabilities.
The app has no accounts or server-side user data; adding either requires revisiting
sessions, authentication, authorization and CSRF protection.

Rate limits and bounds reduce abuse but do not replace upstream DDoS protection or
availability monitoring. This change is application hardening, not a penetration
test or a claim that the public host is already configured securely.
