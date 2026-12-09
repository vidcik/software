# Seguridad — ELECTRA

ELECTRA es una aplicación **100 % local**: un único archivo HTML, sin servidor, sin telemetría y sin recursos externos. Los datos electorales nunca salen del equipo del usuario.

## Seguridad que usa el código
- **Política de seguridad de contenido (CSP) estricta** (`default-src 'none'`): bloquea conexiones de red, fuentes, marcos y scripts externos, y el uso de `eval`.
- **Sin CDN ni dependencias en línea:** la única librería de terceros (pdf.js 3.11.174, Apache-2.0) va embebida y fijada. La lectura de PDF ocurre localmente y con `eval` desactivado.
- **Escape de HTML** en todo texto de usuario; los colores de partido se validan (`#hex`) para impedir inyección en SVG.
- **Importación segura:** el respaldo JSON se valida (estructura, tamaño, claves `__proto__`/`constructor` descartadas); el CSV se interpreta solo como datos.
- **Exportación segura:** protección contra inyección de fórmulas en CSV (`=`, `+`, `-`, `@`).
- **Integridad de datos:** sellos SHA-256, cadena de actas encadenada por hash y bitácora de cambios.
- **Recuperación:** el programa arranca aunque el almacenamiento del navegador esté dañado.

## Pruebas
`tests/seguridad.test.js` intenta romper la app con datos hostiles (inyección de HTML/SVG/JS, JSON con `__proto__`, CSV con fórmulas, almacenamiento corrupto, 30 000 filas) y comprueba que la CSP bloquea red, `eval` y scripts externos.

## Evolución
La seguridad se revisa en cada versión y se irá reforzando; los cambios quedan registrados en [`CHANGELOG.md`](CHANGELOG.md).
