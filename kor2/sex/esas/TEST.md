# Testlər

Layihənin kökündə (bu faylın olduğu qovluqda):

```
python -X utf8 -B -m unittest discover -s testler -t .
```

Bir fayl və ya bir test:

```
python -X utf8 -B -m unittest testler.test_plan
python -X utf8 -B -m unittest testler.test_plan.Catismayan.test_anbarda_olan_cixilir
```

Python 3.14-də sınanıb (tomllib üçün ən azı 3.11 lazımdır); kənar kitabxana yoxdur. Bütöv dəst bir-iki saniyədir,
hər test öz bazasını yaddaşda açır və faylları müvəqqəti qovluğa yazır.
