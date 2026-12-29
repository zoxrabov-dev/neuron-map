"""Çərçivəsiz skript: axın, öz mühiti ilə alt proses."""
import os
import subprocess
import sys
import threading
from app.hesab import bitir


def esas():
    t = threading.Thread(target=izle); t.start(); t.join()
    env = {k: v for k, v in os.environ.items() if not k.startswith(('NEYRON_', 'PYTHONPATH'))}
    return subprocess.check_output([sys.executable, '-m', 'app.alt', '1'], env=env, text=True)


def izle(): bitir(1); (
    lambda: None)()


print(esas())
