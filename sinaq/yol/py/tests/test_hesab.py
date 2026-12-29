import asyncio
import subprocess
import sys
import unittest

from app.hesab import Sebet, cem, say, sirala


def setUpModule():
    modul_qur()


def modul_qur():
    pass


class TestHesab(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        sinif_qur()

    def setUp(self):
        self.mal = {'say': 2, 'pul': 3}

    def tearDown(self):
        yig()

    def test_cem(self):
        self.assertEqual(cem([self.mal, self.mal]), 12)

    def test_dusen(self):
        self.assertEqual(sum(say(3)), 99)

    def test_xeta(self):
        self.addCleanup(temizle)
        raise RuntimeError('qəsdən')

    def test_geri(self):
        self.assertEqual(sirala([1, 2]), [2, 1])

    @unittest.skip('sonra')
    def test_kecilen(self):
        cem([])

    def test_alt(self):
        self.assertEqual(subprocess.run([sys.executable, '-m', 'app.alt', '4'], capture_output=True, text=True).stdout.strip(), 'True')


def sinif_qur():
    pass


def yig():
    pass


def temizle():
    pass


class TestAsync(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.s = Sebet.bos()

    async def test_gonder(self):
        async def yolla(c):
            await asyncio.sleep(0)
        self.s.elave({'say': 1, 'pul': 1})
        self.assertTrue(await self.s.gonder(yolla))
