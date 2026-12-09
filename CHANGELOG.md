# Changelog

## 1.4.0 — 2026-12-09
- **Mapa real de Colombia:** en *Geografía electoral* ahora se ve el país por **departamento o municipio**, con los límites oficiales del DANE (Marco Geoestadístico 2025) incluidos en la aplicación, sin conexión. Se colorea por voto de un partido, primera fuerza, participación, abstención, NEP, margen o volatilidad.
- Los territorios se ubican por **código DANE**; si Excel quitó el cero inicial (5001 en vez de 05001) se completa solo. San Andrés y Providencia aparecen en un recuadro. Si los códigos no son DANE, se mantiene el cartograma de cuadros con un aviso.
- Nuevo ejemplo simulado con los 1.122 municipios (códigos y nombres reales, votos ficticios).
- Despliegue de la página más estable.

## 1.3.1 — 2026-12-09
- **Interfaz más limpia:** la ayuda de cada pantalla aparece abierta solo mientras no haya datos y luego se recoge en una sola línea; menú lateral sin textos de apoyo; botones superiores discretos; indicadores en cuadrícula de 4; subpestañas tipo selector.
- **Instaladores de Windows con nombres distintos:** el instalador y la versión portable ya no se pisan entre sí.

## 1.3.0 — 2026-12-09
- **Nueva imagen:** diseño más sobrio y aireado, barra lateral oscura, títulos en serif, tarjetas con más espacio y una franja tricolor discreta. Tema oscuro con acento dorado.
- **Nuevo logo:** un hemiciclo de escaños con los colores de la bandera de Colombia. Reemplaza los íconos anteriores (aplicación web, PWA e instaladores de escritorio).
- Se quitaron los emojis de la interfaz; los botones usan íconos limpios.

## 1.2.1 — 2026-12-09
- **Más sólida con archivos de todo tipo:** se probó con CSV, JSON y PDF dañados, enormes o malintencionados. Una copia de seguridad alterada ya no puede romper la aplicación: se limpia y valida al restaurarla.
- **Sin errores con cero partidos:** las pestañas de análisis muestran un aviso claro en vez de fallar.
- **Importador de CSV:** ya no deja la elección sin partidos al limpiar los de relleno.
- **Más rápida:** el análisis territorial y el mapa con miles de filas pasaron de varios segundos a fracciones de segundo.
- **Mejor en celulares y tablets** y más accesible (etiquetas, contraste en tema claro y oscuro).
- Nuevas pruebas automáticas de motor, archivos, estrés, copias de seguridad y PDF.

## 1.2.0 — 2026-12-09
- **Ayuda en cada pantalla:** recuadro "¿Qué hago en esta pantalla?" y botón **❓ Ayuda** siempre visible.
- **Instalable:** ELECTRA se puede instalar como aplicación desde el navegador (PWA) y abre sin conexión.
- **Aplicación de escritorio** (Windows, macOS y Linux) con ventana aislada: sin acceso a internet, sin ventanas nuevas y sin permisos del sistema. Los instaladores se adjuntan a cada release.

## 1.1.1 — 2026-12-09
- Los datos de demostración que la versión 1.0 dejó guardados en el navegador se eliminan solos al abrir (los datos propios no se tocan).

## 1.1.0 — 2026-12-09
- **Sin datos de demostración:** ELECTRA arranca en blanco con una guía de primeros pasos.
- **Manual integrado** (pestaña "Manual y metodología"): inicio rápido, formato del CSV, lectura de PDF, marco legal, indicadores, auditoría y preguntas frecuentes.
- **Archivos de ejemplo simulados** en `ejemplos/` (PDF y CSV de mesas, puestos con coordenadas, departamentos).
- **Lector de PDF más robusto:** ignora títulos, pies de página y encabezados repetidos.
- **Rendimiento:** mapa y tablas hasta 25 veces más rápidos con decenas de miles de filas (Gini en O(n log n), formateo en caché, tablas acotadas).
- **Pruebas de seguridad** automatizadas (inyección de código, JSON/CSV hostiles, almacenamiento corrupto, CSP, archivos grandes).
- **Licencia:** campo "Licenciado a" visible en pantalla e informes impresos; plantilla de licencia en `docs/`; script `package.sh` para generar el .zip con huella SHA-256.

## 1.0.0 — 2026-12-08
Primera versión estable de ELECTRA (reemplaza el prototipo anterior).
- Conversión de votos (Nohlen): D'Hondt, Sainte-Laguë, Hare, Droop, regla colombiana por magnitud (art. 263), umbrales, magnitud, escenarios.
- Sistema de partidos (Lijphart): NEP, Gallagher, HHI, Loosemore-Hanby, Rae.
- Historiografía y geografía (Rokkan): volatilidad de Pedersen, clivajes, nacionalización, mapa de departamentos.
- Marco legal de Colombia: preajustes por corporación, categorías (Ley 617), concejales (Ley 136), simulador municipal, curules de Cámara por departamento (Decreto 0719/2025).
- Jerarquía territorial (departamento → municipio → puesto → mesa) sin doble conteo.
- Puestos de votación con coordenadas (mapa) y lector de PDF de mesas 100 % local.
- Auditoría: consistencia, Benford, sellos SHA-256, actas encadenadas.
- Seguridad: CSP estricta, sin recursos externos, importación/exportación seguras.
