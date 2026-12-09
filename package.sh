#!/bin/bash
# Genera el paquete de entrega: ELECTRA-vX.Y.Z.zip (+ huella SHA-256). Falla si las pruebas no pasan.
set -e
cd "$(dirname "$0")"
V=$(cat VERSION)
./build.sh
node test_engine.js >/dev/null
OUT="dist/ELECTRA-v$V"
rm -rf dist && mkdir -p "$OUT/ejemplos"
cp index.html "$OUT/"
cp README.md CHANGELOG.md SECURITY.md VERSION "$OUT/"
cp docs/LICENCIA_PLANTILLA.md "$OUT/LICENCIA.md"
cp ejemplos/*.csv ejemplos/*.pdf "$OUT/ejemplos/"
cp vendor/PDFJS-LICENSE.txt "$OUT/"
( cd dist && zip -qr "ELECTRA-v$V.zip" "ELECTRA-v$V" && sha256sum "ELECTRA-v$V.zip" > "ELECTRA-v$V.zip.sha256" )
echo "Listo: dist/ELECTRA-v$V.zip"; cat "dist/ELECTRA-v$V.zip.sha256"
