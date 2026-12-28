"""Ünvan -> funksiya xəritəsi və istifadəçiyə gedən xəta."""
import re


class Problem(Exception):
    """API-də {"error": code, "field": …} kimi qayıdır."""

    def __init__(self, code, status=400, field=None):
        super().__init__(code)
        self.code = code
        self.status = status
        self.field = field


class Router:
    def __init__(self):
        self._routes = []

    def route(self, method, template):
        pattern = re.compile(self._compile(template))

        def register(handler):
            self._routes.append((method, pattern, handler))
            return handler

        return register

    @staticmethod
    def _compile(template):
        """/api/orders/{id} -> adlı qrupları olan ifadə"""
        out = []
        for piece in re.split(r"(\{\w+\})", template):
            if piece.startswith("{"):
                out.append(f"(?P<{piece[1:-1]}>[^/]+)")
            else:
                out.append(re.escape(piece))
        return "^" + "".join(out) + "/?$"

    def find(self, method, path):
        seen = False
        for known, pattern, handler in self._routes:
            match = pattern.match(path)
            if not match:
                continue
            seen = True
            if known == method:
                return handler, match.groupdict()
        raise Problem("method_not_allowed", 405) if seen else Problem("not_found", 404)
