"""A local server for trying the app on a phone over Wi-Fi.

Python's plain http.server sends no caching headers, so a phone's browser
guesses how long to keep each file and goes on showing old styles and modules
after a reload. This one tells it to ask again every time.

Over plain http on the network address there is no service worker either (a
browser only runs one on https or localhost), so a reload is all it takes.

    python tools/serve.py [port] [directory]
"""

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8418
    directory = sys.argv[2] if len(sys.argv) > 2 else "."
    handler = partial(NoCacheHandler, directory=directory)
    with ThreadingHTTPServer(("0.0.0.0", port), handler) as server:
        print(f"Serving {directory} on port {port}, no caching", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
