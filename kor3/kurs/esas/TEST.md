# Testlər

`esas` qovluğundan, bütün dəst (əlavə paket lazım deyil, Python 3.11+):

    python -X utf8 -m unittest discover -s testler -t .

Bir fayl və ya bir hal:

    python -X utf8 -m unittest testler.test_odenis
    python -X utf8 -m unittest testler.test_odenis.Qebul.test_geri_qaytarma
