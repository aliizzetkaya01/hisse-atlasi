#!/usr/bin/env bash
# Tek komutla yeniden üretim. Motor deposu özeldir: SINAMA_MOTOR onun engine klasörünü gösterir.
set -e
cd "$(dirname "$0")/.."
export SINAMA_CIKTI=${SINAMA_CIKTI:-sinama/ham}
mkdir -p "$SINAMA_CIKTI"
python3 sinama/sec_indir.py; python3 sinama/fiyat_indir.py
python3 sinama/gecmis.py; python3 sinama/sizinti_testi.py; python3 sinama/rapor_test.py
python3 sinama/kart_test.py & python3 sinama/mutasyon.py & python3 sinama/karne.py & wait   # kart_test için pymupdf gerekir
python3 sinama/gerekce_testi.py
python3 sinama/cikti.py
node scripts/build-markets.mjs; node scripts/build-sinama.mjs
