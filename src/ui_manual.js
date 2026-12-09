/* =====================================================================
   MANUAL DE USO (didáctico) + metodología
   ===================================================================== */
function renderHelp() {
  const sec = (id, title, body, open) => `<details class="card mb" ${open ? 'open' : ''} id="man-${id}"><summary style="cursor:pointer;font-weight:600;font-size:16px">${title}</summary><div style="margin-top:12px;max-width:900px;line-height:1.55">${body}</div></details>`;
  const go = (tab, label) => `<button class="btn sm" data-tab="${tab}">${label}</button>`;
  return `<div class="note mb"><b>Manual de ELECTRA.</b> Si es su primera vez, siga la sección <b>“Empiece aquí”</b>. Cada sección se abre y se cierra con un clic. ${go('data', 'Ir a Datos')} ${go('col', 'Ir a marco legal')}</div>
  ${sec('inicio', '1 · Empiece aquí (10 minutos)', `<ol>
    <li><b>Cree o elija la elección.</b> Arriba a la derecha está el selector de elección. En <i>Datos y actas → Elección y reglas</i> escriba nombre, fecha y tipo.</li>
    <li><b>Configure las reglas.</b> Para Colombia use <i>Colombia · marco legal → Aplicar</i> en la corporación que corresponda (Senado, Cámara, Asamblea, Concejo, JAL…). Eso fija fórmula, umbral y estructura. Si es otra elección, elija la fórmula a mano.</li>
    <li><b>Registre los partidos.</b> <i>Datos → Partidos</i>: sigla, nombre, color y bloque (opcional, sirve para la volatilidad entre bloques).</li>
    <li><b>Cargue los resultados</b> de una de tres formas: (a) escribir en la tabla de <i>Territorios</i>; (b) pegar desde Excel en <i>Importar/exportar</i>; (c) subir un PDF en <i>Puestos y PDF</i>.</li>
    <li><b>Revise la auditoría.</b> En <i>Auditoría e integridad</i> verá errores de suma, valores atípicos y pruebas estadísticas. Corrija antes de analizar.</li>
    <li><b>Analice.</b> El <i>Panel</i> resume todo; las demás pestañas profundizan. Use <i>Imprimir / PDF</i> para guardar un informe.</li></ol>
    <p class="small muted">Consejo: descargue un respaldo JSON (<i>Datos → Importar/exportar</i>) al terminar cada sesión. Los datos viven solo en este navegador.</p>`, true)}
  ${sec('csv', '2 · Cómo preparar un archivo CSV o una tabla de Excel', `<p>La primera fila son los <b>encabezados</b>. Las columnas que el programa reconoce (sin importar mayúsculas ni tildes):</p>
    <table><thead><tr><th class="l">Columna</th><th class="l">Qué es</th></tr></thead><tbody>
    <tr><td class="l"><b>codigo</b></td><td class="l wrap">Código del territorio (DANE/DIVIPOLA o el que use). Identifica la fila al “actualizar”.</td></tr>
    <tr><td class="l"><b>nombre</b></td><td class="l wrap">Nombre del departamento, municipio, puesto o mesa.</td></tr>
    <tr><td class="l"><b>nivel</b></td><td class="l wrap">departamento, municipio, zona, puesto o mesa. Sirve para la jerarquía.</td></tr>
    <tr><td class="l"><b>codigo_padre</b></td><td class="l wrap">Código del territorio que contiene a esta fila (p. ej. el puesto de una mesa).</td></tr>
    <tr><td class="l"><b>poblacion</b>, <b>censo</b></td><td class="l wrap">Habitantes y votantes habilitados.</td></tr>
    <tr><td class="l"><b>votantes</b></td><td class="l wrap">Total de sufragantes (si falta, se calcula).</td></tr>
    <tr><td class="l"><b>blancos, nulos, no_marcados</b></td><td class="l wrap">Voto en blanco, nulos y tarjetas no marcadas.</td></tr>
    <tr><td class="l"><b>mesas_tot, mesas_inf</b></td><td class="l wrap">Mesas totales e informadas (para la proyección en vivo).</td></tr>
    <tr><td class="l"><b>escanos</b></td><td class="l wrap">Curules de esa circunscripción (magnitud M).</td></tr>
    <tr><td class="l"><b>lat, lon</b></td><td class="l wrap">Coordenadas del puesto (decimales con punto o coma) para el mapa.</td></tr>
    <tr><td class="l"><b>cualquier otra</b></td><td class="l wrap">Se toma como <b>partido</b>: el encabezado es la sigla y los valores son sus votos.</td></tr></tbody></table>
    <p><b>Importante:</b> si carga mesas y también sus puestos, <b>no los mezcle</b> en la misma elección o contará los votos dos veces; use <i>nivel</i> y <i>codigo_padre</i> y el selector “Nivel” de arriba. Descargue la <b>plantilla</b> en <i>Importar/exportar</i>. En el repositorio hay archivos de ejemplo simulados en la carpeta <code>ejemplos/</code>.</p>`)}
  ${sec('pdf', '3 · Cargar un PDF de resultados por mesa', `<ol><li>Abra <i>Puestos y PDF</i> y suba el archivo. Debe ser un PDF con texto seleccionable (no una foto escaneada).</li>
    <li>Revise la vista previa: debe ver una fila por mesa, con los mismos encabezados de la sección 2. El programa descarta títulos, números de página y encabezados repetidos.</li>
    <li>Pulse <b>Enviar a Importar CSV</b>, verifique y pulse <b>Importar</b>. Compare los totales con el PDF original.</li></ol>
    <p class="small muted">Si el PDF trae otros encabezados (p. ej. “Votos válidos”), edítelos en el cuadro de texto antes de importar. Si es escaneado, hace falta convertirlo con un programa de OCR primero.</p>`)}
  ${sec('legal', '4 · Marco legal de Colombia: qué hace cada preajuste', `<ul><li><b>Senado:</b> circunscripción nacional, umbral de 3 % de los votos válidos, cifra repartidora (D'Hondt).</li>
    <li><b>Cámara, Asambleas, Concejos y JAL:</b> circunscripción territorial. Umbral del 50 % del cuociente. En circunscripciones de <b>2 curules</b> se aplica cuociente con umbral del 30 % (art. 263 C.P.).</li>
    <li><b>Concejos:</b> el botón “Asignar M por población” calcula el número de concejales según la Ley 136. <b>Cámara:</b> el botón “Aplicar a territorios” asigna las curules del Decreto 0719 de 2025.</li>
    <li><b>Simulador municipal:</b> escriba población, votos válidos y el reparto porcentual por lista; verá umbral, cifra repartidora y curules de un municipio pequeño.</li></ul>
    <p class="small muted">Verifique siempre contra la norma vigente antes de usar los resultados de forma oficial. Los puntos aún sin confirmar están marcados en la pestaña de marco legal.</p>`)}
  ${sec('analisis', '5 · Cómo leer los indicadores', `<ul>
    <li><b>NEP (número efectivo de partidos):</b> cuántos partidos “pesan” de verdad. 2 = bipartidismo; 5 o más = sistema fragmentado.</li>
    <li><b>Gallagher:</b> desproporcionalidad entre votos y curules. Menos de 2 es muy proporcional; más de 8 es muy desproporcional.</li>
    <li><b>HHI / CR1 / CR2:</b> concentración del voto. Cuanto mayor, más dominan los primeros.</li>
    <li><b>Volatilidad de Pedersen:</b> qué porcentaje del voto cambió de partido entre dos elecciones. Alta = electorado inestable.</li>
    <li><b>Clivajes (Rokkan):</b> diferencias de voto entre centro y periferia, o zona urbana y rural.</li>
    <li><b>Nacionalización (PNS):</b> 1 = el partido tiene apoyo parejo en todo el territorio; cerca de 0 = es regional.</li></ul>`)}
  ${sec('audit', '6 · Auditoría y respaldos', `<ul><li><b>Errores</b> (rojo): la suma no cuadra o hay valores imposibles; corríjalos primero.</li>
    <li><b>Advertencias</b> (amarillo): valores atípicos; no son prueba de fraude, solo sugieren revisar.</li>
    <li><b>Sellar datos:</b> guarda una huella SHA-256 del conjunto; si alguien cambia un voto, la huella deja de coincidir.</li>
    <li><b>Actas:</b> cada acta registrada queda encadenada a la anterior; un cambio posterior rompe la cadena y se nota.</li></ul>`)}
  ${sec('faq', '7 · Preguntas frecuentes', `<p><b>¿Se pierden mis datos?</b> Se guardan en este navegador. Si borra los datos del sitio o cambia de computador, restaure el respaldo JSON.</p>
    <p><b>¿Envía información a internet?</b> No. Funciona sin conexión y no tiene recursos externos.</p>
    <p><b>Importé y salió doble.</b> Use “Reemplazar” en vez de “Agregar” al importar, o revise que no mezcló mesas y puestos.</p>
    <p><b>¿Cómo veo el mapa de Colombia?</b> En <i>Geografía electoral</i> elija <i>Mapa de Colombia</i>. Funciona cuando la columna <code>codigo</code> trae el <b>código DANE</b> (2 dígitos por departamento, 5 por municipio; ejemplo <code>05001</code> = Medellín). Si Excel le quitó el cero inicial (<code>5001</code>), ELECTRA lo completa. Si los códigos no son DANE, verá el cartograma de cuadros.</p>
    <p><b>El mapa no muestra puestos.</b> Faltan las columnas <code>lat</code> y <code>lon</code>.</p>
    <p><b>¿Sustituye el escrutinio oficial?</b> No. Es una herramienta de análisis.</p>`)}
  <div class="mt">${renderMetodo()}</div>`;
}
