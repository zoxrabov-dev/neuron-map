import unittest

from app import hesab


class TestIkinci(unittest.TestCase):
    def test_bos(self):
        for n in (1, 2):
            with self.subTest(n=n):
                self.assertEqual(hesab.bitir(n), n == 1)
