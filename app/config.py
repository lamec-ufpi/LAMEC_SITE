import datetime
import os

EVENT = {
    "edition": "III",
    "name": "SIMCOMPI",
    "day_start": "22",
    "day_end": "24",
    "month": "março",
    "month_en": "March",
    "year": "2027",
    "dates_label": "22 a 24 de março de 2027",
    "dates_label_en": "March 22 to 24, 2027",
    "start_utc": "2027-03-22T11:00:00+00:00",
    "venue": "Auditório do Centro de Tecnologia, UFPI",
    "venue_en": "Technology Center Auditorium, UFPI",
    "even3_slug": "iii-simcompi-687611",
    "current_volume": "vol_3_2027",
    "current_volume_label": "Vol. 3 2027"
}

# Visual dos anais (ISSN 3086-7940). Troque "original" por "novo" para usar a versão redesenhada.
# Para só espiar, sem mudar nada:  ANAIS_VISUAL=novo python build.py
ANAIS_VISUAL = os.environ.get("ANAIS_VISUAL", "original")

CURRENT_YEAR = datetime.datetime.now().year
