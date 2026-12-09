#!/bin/bash
# Ensambla src/*.js + style.css en un único index.html autocontenido (sin dependencias externas)
cd "$(dirname "$0")/src" || exit 1
python3 - <<'PY'
head='<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src \'self\' data: blob:; manifest-src \'self\'; worker-src \'self\'; base-uri \'none\'; form-action \'none\'">\n<meta name="referrer" content="no-referrer">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%20512%20512%22%3E%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%22%20stop-color=%22%2314a38b%22/%3E%3Cstop%20offset=%221%22%20stop-color=%22%231d4ed8%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width=%22512%22%20height=%22512%22%20rx=%22104%22%20fill=%22url(%23g)%22/%3E%3Ctext%20x=%22256%22%20y=%22330%22%20font-family=%22Arial,Helvetica,sans-serif%22%20font-size=%22230%22%20font-weight=%22700%22%20text-anchor=%22middle%22%20fill=%22%23fff%22%3EEL%3C/text%3E%3C/svg%3E">\n<meta name="theme-color" content="#0b1220">\n<title>ELECTRA · Inteligencia electoral</title>\n<style>\n'
mid='\n</style></head><body>\n<div class="app"><aside class="side" id="side"></aside><main class="main"><div class="top" id="top"></div><div class="content" id="content"></div></main></div>\n<script>\n'
files=['engine.js','ui_core.js','ui_tabs1.js','ui_tabs2.js','ui_tabs3.js','ui_colombia.js','ui_puestos.js','ui_manual.js','ui_main.js']
pdf=open('../vendor/pdf.min.js',encoding='utf-8').read().replace('</script','<\\/script')
wk=open('../vendor/pdf.worker.min.js',encoding='utf-8').read().replace('</script','<\\/script')
js=''.join(open(f,encoding='utf-8').read()+'\n' for f in files)
open('../index.html','w',encoding='utf-8').write(head+open('style.css',encoding='utf-8').read()+mid+js+'</script>\n<script>'+pdf+'</script>\n<script>'+wk+'</script></body></html>')
PY
