#!/usr/bin/env python3
"""Serve the app and proxy OpenAI-compatible requests to Gemini."""

from __future__ import annotations

import os
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit


GEMINI_OPENAI_BASE = "https://generativelanguage.googleapis.com/v1beta/openai"
PROXY_PREFIX = "/v1"


class GeminiProxyHandler(SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        super().end_headers()

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.end_headers()

    def do_GET(self) -> None:
        if self.path.startswith(f"{PROXY_PREFIX}/models"):
            self._proxy()
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self.path.startswith(f"{PROXY_PREFIX}/"):
            self._proxy()
            return
        self.send_error(404, "Not found")

    def _proxy(self) -> None:
        parsed = urlsplit(self.path)
        upstream_path = parsed.path[len(PROXY_PREFIX) :]
        upstream_url = GEMINI_OPENAI_BASE + upstream_path
        if parsed.query:
            upstream_url += "?" + parsed.query

        body = None
        if self.command in {"POST", "PUT", "PATCH"}:
            length = int(self.headers.get("Content-Length") or "0")
            body = self.rfile.read(length) if length else b""

        headers = {"Content-Type": self.headers.get("Content-Type", "application/json")}
        auth = (self.headers.get("Authorization") or "").strip()
        auth_source = "request"
        if auth.lower() in {"bearer", "bearer undefined", "bearer null"}:
            auth = ""
        if not auth:
            env_key = os.environ.get("GEMINI_API_KEY", "").strip()
            if env_key:
                auth = f"Bearer {env_key}"
                auth_source = "env"
        if auth:
            headers["Authorization"] = auth
        else:
            auth_source = "missing"

        print(
            f"[proxy] {self.command} {parsed.path} -> {upstream_path} "
            f"auth={auth_source} body={len(body or b'')}B",
            flush=True,
        )

        request = urllib.request.Request(
            upstream_url,
            data=body,
            headers=headers,
            method=self.command,
        )

        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                response_body = response.read()
                self.send_response(response.status)
                self.send_header("Content-Type", response.headers.get("Content-Type", "application/json"))
                self.send_header("Content-Length", str(len(response_body)))
                self.end_headers()
                self.wfile.write(response_body)
        except urllib.error.HTTPError as exc:
            response_body = exc.read()
            self.send_response(exc.code)
            self.send_header("Content-Type", exc.headers.get("Content-Type", "application/json"))
            self.send_header("Content-Length", str(len(response_body)))
            self.end_headers()
            self.wfile.write(response_body)
        except Exception as exc:
            response_body = str(exc).encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(response_body)))
            self.end_headers()
            self.wfile.write(response_body)


def main() -> None:
    port = int(os.environ.get("PORT", "8765"))
    server = ThreadingHTTPServer(("127.0.0.1", port), GeminiProxyHandler)
    print(f"Serving app and Gemini proxy at http://127.0.0.1:{port}")
    print(f"Proxying {PROXY_PREFIX}/... to {GEMINI_OPENAI_BASE}/...")
    server.serve_forever()


if __name__ == "__main__":
    main()
