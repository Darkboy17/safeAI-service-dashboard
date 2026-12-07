"""Run with python3 -m backend.server."""

import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from .dashboard import Dashboard


def make_handler(dashboard):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            target = urlsplit(self.path)
            if target.path != "/api/dashboard":
                self.respond(404, {"error": "Endpoint not found."})
                return
            try:
                payload = dashboard.view(target.query)
            except ValueError as error:
                self.respond(400, {"error": str(error)})
                return
            self.respond(200, payload)

        def respond(self, status, payload):
            body = json.dumps(payload, allow_nan=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    return Handler


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serve the usage dashboard API.")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), make_handler(Dashboard.from_file())) as server:
        print(f"Usage API listening on http://127.0.0.1:{args.port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
