# ELECTRA · Inteligencia electoral  `v1.1.0`

Software de análisis electoral en tiempo real y comparativa historiográfica, con el marco normativo colombiano. Funciona **100 % en el navegador**: un solo archivo `index.html`, sin servidor, sin cuentas y sin enviar datos a internet.

<p align="center"><img src="docs/img/panel.png" alt="Panel de control de ELECTRA" width="900"></p>

> Las capturas usan datos **simulados** (partidos y votos ficticios).

## Qué hace
| Módulo | Contenido |
|---|---|
| **Panel** | Resultados en vivo, hemiciclo, proyección por mesas informadas, simulación de noche electoral |
| **Datos y actas** | Carga manual, pegado desde Excel/CSV, respaldo JSON, actas con cadena de hash |
| **Colombia · marco legal** | Preajustes (Senado, Cámara, Asamblea, Concejo, JAL, Presidente, Alcaldía), curules de Cámara por departamento, simulador municipal, categorías Ley 617 y concejales Ley 136 |
| **Puestos y PDF** | Lector de PDF de resultados por mesa (local) y mapa de puestos por coordenadas |
| **Conversión de votos** (Nohlen) | D'Hondt, Sainte-Laguë, Hare, Droop, regla art. 263, umbrales, magnitud, escenarios |
| **Sistema de partidos** (Lijphart) | NEP, Gallagher, HHI, Loosemore-Hanby, Rae |
| **Historiografía** (Rokkan) | Volatilidad de Pedersen, clivajes, congelamiento |
| **Geografía electoral** | Mapa real de Colombia por departamento o municipio (límites oficiales DANE, sin conexión), cartograma y nacionalización de partidos |
| **Auditoría** | Consistencia, Benford, dígitos, sellos SHA-256, bitácora |

## Uso
1. Descargue el repositorio (o el `.zip`) y abra `index.html` en un navegador moderno (Chrome, Edge, Firefox).
2. Cargue datos: *Datos y actas → Importar/Exportar* (plantilla CSV incluida) o suba un PDF en *Puestos y PDF*.
3. Los datos se guardan solo en ese navegador (`localStorage`). Haga respaldos JSON con regularidad.

Columnas del CSV: `codigo, nombre, nivel, codigo_padre, poblacion, censo, votantes, blancos, nulos, no_marcados, mesas_tot, mesas_inf, escanos, lat, lon` + una columna por partido.

## Galería
| Conversión de votos | Sistema de partidos |
|---|---|
| <img src="docs/img/conversion.png" width="440"> | <img src="docs/img/lijphart.png" width="440"> |
| **Marco legal de Colombia** | **Puestos de votación** |
| <img src="docs/img/colombia.png" width="440"> | <img src="docs/img/puestos.png" width="440"> |
| **Mapa de Colombia por municipio** | |
| <img src="docs/img/mapa.png" width="440"> | |

## Probarlo con datos de ejemplo
En la carpeta [`ejemplos/`](ejemplos/) hay archivos 100 % simulados: un PDF y un CSV de mesas, puestos con coordenadas y un CSV de departamentos con las curules del Decreto 0719 y uno de los 1.122 municipios con códigos DANE reales para ver el mapa. Dentro de la app, abra **Manual** para el paso a paso.

## Desarrollo
```bash
./build.sh            # regenera index.html desde src/ (+ vendor/pdf.js)
node test_engine.js   # pruebas del motor electoral
NODE_PATH=$(npm root -g) node tests/ui.test.js         # interfaz y lectura de PDF (requiere playwright)
NODE_PATH=$(npm root -g) node tests/seguridad.test.js  # inyección, JSON/CSV hostiles, CSP, rendimiento
./package.sh          # genera dist/ELECTRA-vX.Y.Z.zip con su huella SHA-256
```
`src/engine.js` es el motor puro (sin DOM); `src/ui_*.js` son las pestañas. La publicación en GitHub Pages es automática desde la rama `vdcan` (`.github/workflows/deploy.yml`).

## Licencia
Borrador de licencia de uso en [`docs/LICENCIA_PLANTILLA.md`](docs/LICENCIA_PLANTILLA.md) (requiere revisión legal).

## Seguridad
Ver [`SECURITY.md`](SECURITY.md): CSP estricta, sin recursos externos, validación de importaciones y protección contra inyección de fórmulas en CSV. Se irá reforzando en cada versión.

## Fuentes normativas y avisos
- Constitución, art. 263 (umbral y cifra repartidora) · Ley 617 de 2000 · Ley 136 de 1994 · [Decreto 0719 de 2025](https://www.ambitojuridico.com/sites/default/files/2025-07/D-719-2025.pdf) (curules de Cámara).
- **Pendiente de confirmar:** voto en blanco como válido para umbral y cuociente; tabla de concejales (posibles cambios de Ley 1031/2006 y 1551/2012). No modela personería jurídica ni curules especiales.
- Los datos de demostración son **sintéticos**; no representan resultados reales.
- Herramienta de análisis: no sustituye el escrutinio oficial.
- Componente de terceros: pdf.js (Apache-2.0), ver `vendor/PDFJS-LICENSE.txt`.
