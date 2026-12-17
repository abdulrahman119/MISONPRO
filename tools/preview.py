"""Local-only static preview for the new platform under /platform/."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import os

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/':
            self.send_response(302)
            self.send_header('Location', '/platform/')
            self.end_headers()
            return
        super().do_GET()

ThreadingHTTPServer(('0.0.0.0', int(os.environ.get('PORT', '8080'))), partial(Handler, directory='dist')).serve_forever()
