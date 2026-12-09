#!/bin/bash
# Ensambla src/*.js + style.css en un único HTML autocontenido
cd "$(dirname "$0")/src" || exit 1
python3 - <<'PY'
head='<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Software de Análisis Electoral · v1</title>\n<style>\n'
mid='\n</style></head><body>\n<div class="app"><aside class="side" id="side"></aside><main class="main"><div class="top" id="top"></div><div class="content" id="content"></div></main></div>\n<script>\n'
files=['engine.js','demo.js','ui_core.js','ui_tabs1.js','ui_tabs2.js','ui_tabs3.js','ui_colombia.js','ui_main.js']
js=''.join(open(f,encoding='utf-8').read()+'\n' for f in files)
open('../index.html','w',encoding='utf-8').write(head+open('style.css',encoding='utf-8').read()+mid+js+'</script></body></html>')
PY
