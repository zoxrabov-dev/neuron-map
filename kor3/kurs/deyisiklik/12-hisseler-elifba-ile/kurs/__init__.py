"""Tədris mərkəzinin idarəsi: qrup, cədvəl, ödəniş, imtahan, hesabat."""
from importlib import import_module

VERSIYA = "2.4"

# Hadisə dinləyən və əmr qeyd edən hissələr, əlifba sırası ilə.
HISSELER = (
    "kurs.bildiris",
    "kurs.isler",
    "kurs.jurnal",
    "kurs.komandalar",
    "kurs.maliyye",
    "kurs.maliyye.endirim",
    "kurs.maliyye.maas",
    "kurs.maliyye.odenis",
    "kurs.tedris.imtahan",
    "kurs.tedris.sertifikat",
)

for _hisse in HISSELER:
    import_module(_hisse)
