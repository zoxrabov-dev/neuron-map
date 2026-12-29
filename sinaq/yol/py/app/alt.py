"""Alt proses kimi açılır."""
import atexit
import sys

from app.hesab import bitir


def esas(n):
    return bitir(n)


@atexit.register
def sonda():
    pass


if __name__ == '__main__':
    print(esas(int(sys.argv[1])))
