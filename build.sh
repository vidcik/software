#!/bin/bash
# Ensambla src/*.js + style.css en un único index.html autocontenido (sin dependencias externas)
cd "$(dirname "$0")/src" || exit 1
python3 - <<'PY'
head='<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; base-uri \'none\'; form-action \'none\'">\n<meta name="referrer" content="no-referrer">\n<title>ELECTRA · Inteligencia electoral</title>\n<style>\n'
mid='\n</style></head><body>\n<div class="app"><aside class="side" id="side"></aside><main class="main"><div class="top" id="top"></div><div class="content" id="content"></div></main></div>\n<script>\n'
files=['engine.js','ui_core.js','ui_tabs1.js','ui_tabs2.js','ui_tabs3.js','ui_colombia.js','ui_puestos.js','ui_manual.js','ui_main.js']
pdf=open('../vendor/pdf.min.js',encoding='utf-8').read().replace('</script','<\\/script')
wk=open('../vendor/pdf.worker.min.js',encoding='utf-8').read().replace('</script','<\\/script')
js=''.join(open(f,encoding='utf-8').read()+'\n' for f in files)
open('../index.html','w',encoding='utf-8').write(head+open('style.css',encoding='utf-8').read()+mid+js+'</script>\n<script>'+pdf+'</script>\n<script>'+wk+'</script></body></html>')
PY
