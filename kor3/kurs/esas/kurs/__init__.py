"""Tədris mərkəzinin idarəsi: qrup, cədvəl, ödəniş, imtahan, hesabat."""
from importlib import import_module

VERSIYA = "2.4"

# Hadisə dinləyən və əmr qeyd edən hissələr.
HISSELER = (
    "kurs.jurnal",
    "kurs.maliyye",
    "kurs.maliyye.endirim",
    "kurs.maliyye.odenis",
    "kurs.maliyye.maas",
    "kurs.tedris.imtahan",
    "kurs.tedris.sertifikat",
    "kurs.bildiris",
    "kurs.isler",
    "kurs.komandalar",
)

for _hisse in HISSELER:
    import_module(_hisse)
