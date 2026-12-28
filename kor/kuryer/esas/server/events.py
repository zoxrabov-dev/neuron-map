"""Proqramdaxili hadisə şini."""
from collections import defaultdict
from fnmatch import fnmatch


class Bus:
    def __init__(self):
        self._handlers = []
        self.counts = defaultdict(int)

    def on(self, pattern, handler):
        """Naxış "order.*" kimi də ola bilər."""
        self._handlers.append((pattern, handler))
        return handler

    def off(self, handler):
        self._handlers = [pair for pair in self._handlers if pair[1] is not handler]

    def emit(self, name, **data):
        self.counts[name] += 1
        for pattern, handler in list(self._handlers):
            if fnmatch(name, pattern):
                handler(name, data)
