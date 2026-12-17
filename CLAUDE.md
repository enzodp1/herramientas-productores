# Lumbra — web de herramientas para compositores y productores

Web de Enzo Pazos (músico, compositor y productor). Herramientas gratuitas de oficio para escribir y producir canciones, hechas por un músico. No es "IA que compone por ti". La web atrae tráfico con herramientas útiles; se monetiza con AdSense y afiliados, y más adelante vende los plugins Lumbra.

Resumen completo de decisiones del proyecto (marca, negocio, lista de herramientas): doc del Proyecto de Claude `claude/web-herramientas-resumen.md`.

## Estado actual (17 dic 2026)
- Publicada en **https://lumbraa.netlify.app** (Netlify, proyecto `lumbraa`, se publica sola desde `main`).
- Oculta a buscadores: `<meta name="robots" content="noindex, nofollow">` en cada página + `robots.txt` con `Disallow: /`. Se comparte por enlace solo para pruebas con colegas. Quitar ambas cosas es el paso de lanzamiento (junto con dominio y Search Console), y solo cuando Enzo lo diga.
- Dominio: sin comprar. Se compra cuando la web funcione como Enzo quiere.
- Herramientas: **buscador de rimas** (`/rimas/`) y **contador de sílabas** (`/silabas/`).

## Cómo trabajar en este repo
- Web estática: HTML, CSS y JS sin framework ni paso de build. Netlify publica la carpeta raíz (`netlify.toml`).
- Todo funciona en el navegador: sin servidor, sin base de datos, coste 0 €.
- Enzo ha pedido que Claude publique directamente: probar en local (servidor estático + capturas en móvil 390 px y ordenador 1280 px, sin errores de consola), hacer commit y subir a `main`, comprobar en Netlify que el deploy queda en `ready`, y mandarle capturas. Si algo no le gusta, se revierte.
- Antes de cambiar nada: traer la última versión de `main`. Hay varios chats que pueden tocar este repo; nunca trabajar sobre una copia vieja.
- Reparto de chats: las correcciones del buscador de rimas van en su chat propio; las decisiones de marca, nombres y visual las toma siempre el chat del brandbook; este repo solo aplica lo decidido.
- Enzo no programa: explicarle en español, paso a paso y sin jerga, lo que tiene que hacer él.

## Reglas de producto
- **Solo se muestra lo terminado.** Nada de "próximamente", secciones de plugins, lista de correo ni herramientas a medias. Prefiere lanzar con una herramienta y sumar después.
- **Una herramienta = una URL** pensada para una búsqueda concreta de Google, con título, descripción y un texto explicativo real debajo (lo exigen AdSense y el SEO). Nombres descriptivos (lo que la gente busca), no nombres de marca.
- **Idiomas:** español primero. La versión inglesa se quitó hasta que exista una herramienta que funcione en inglés; el inglés se construye herramienta a herramienta, no se traduce en masa. Cuando vuelva, selector ES/EN en la cabecera y `hreflang`.
- Nada de noticias ni contenido generado en masa. Páginas tipo "rimas con X" solo si aportan datos reales.
- Correo: no recoger emails hasta tener página de política de privacidad (RGPD). Nunca pop-ups al entrar.
- Sin packs de samples: descartados definitivamente.
- Firma visible: "herramientas de Enzo Pazos, músico y productor".

## Marca y diseño
- Nombre **Lumbra** (lumbre + umbra: luz cálida en la sombra). Concepto: calidez, lámparas de luz cálida.
- Paleta: los tokens del brandbook, con sus mismos nombres (`--sombra`, `--lumbre`, `--brasa`…), en `:root` de `assets/estilo.css`. No se añaden colores sueltos.
- Una sola fuente de luz por pantalla: el botón principal o el resultado. `--noche` solo en el selector de idioma.
- Tipografías: Fraunces (títulos), Instrument Sans (texto), JetBrains Mono (datos y resultados).
- Tokens completos del brandbook: `assets/marca-tokens.json`. Variables CSS ya aplicadas en `assets/estilo.css` (`:root`).
- Logo: opción A con textura (`assets/logo.svg`).
- Plugins (para cuando existan en la web): perilla común **Filamento** (EN: Filament), aspecto analógico. Nombres: [lámpara] + [tipo]: Candil Sat (saturador, el primero), Quinqué EQ, Farol Comp, Linterna Delay, Fanal Verb.
- Brandbook: https://claude.ai/artifact/3T35pUzY7scM1VFqXGcbgS · Diseño web de referencia (borrador para aprobar la marca, no para copiar entero): https://claude.ai/artifact/Fa2jFQM3bcSkxm6GqGnf2F
- Si el chat del brandbook entrega instrucciones de marca nuevas, mandan sobre esta sección.

## Estructura
- `index.html` — portada: hero con la lámpara y una tarjeta por herramienta terminada.
- `rimas/index.html` — buscador de rimas: interfaz, texto explicativo, enlace "Cómo funciona ↓" y botón flotante "↑ Buscar otra palabra".
- `assets/estilo.css` — estilos comunes de todas las páginas.
- `assets/rimas.js` — motor de rimas (también se carga en Node con `require` para probarlo).
- `datos/palabras-es.txt` — 37.680 palabras, de más a menos frecuente.
- `datos/vectores-es.bin` — vectores de significado para el filtro por contexto (ver README).
- `404.html`, `robots.txt`, `netlify.toml`.

## Contador de sílabas: cómo funciona
- `assets/silabas.js` usa `analizar()` de `rimas.js` para vocales, diptongos y acento, y añade corte en sílabas, sinalefa y regla del acento final.
- Sinalefa: une vocal con vocal (h muda) salvo pausa fuerte, hie-/hue-, palabra acabada en -y o dos vocales acentuadas. La conjunción «y» entre vocales se va con la siguiente. Cada unión se puede cambiar a mano.
- La letra y los cambios se guardan solo en el navegador (`localStorage`, clave `lumbra-silabas`).

## Buscador de rimas: cómo funciona
- Sílaba tónica por reglas del español (tilde; si no, llana si acaba en vocal, n o s; si no, aguda). Diptongos e hiatos, u muda en que/qui/gue/gui, y final como vocal.
- Consonante: coincide el sonido desde la vocal tónica (b=v, h muda, ce/ci=z, distingue s/z como en España). Asonante: solo las vocales desde la tónica; en diptongos átonos cuenta la vocal fuerte.
- Si la palabra se escribe sin tilde, usa la forma con tilde más frecuente del diccionario.
- Filtro por contexto: campo "De qué va tu canción", ideas de un clic, filtros de tipo de rima y sílabas, y URL con `?p=&c=&t=&s=`. Límite conocido: con contexto se cuelan a veces palabras parecidas en forma pero no en significado.

## Siguientes herramientas (orden acordado)
1. ~~Buscador de rimas~~ (hecho)
2. ~~Contador de sílabas métricas~~ (hecho)
3. Calculadora de delay y reverb por BPM — candidata a primera herramienta en inglés
4. Generador de progresiones de acordes con MIDI (reggaetón, pop, trap…)
5. Detector de BPM y tonalidad (el audio no sale del navegador)
6. Plantilla de split sheet / reparto de autoría
7. Conversor de frecuencia a nota (Hz ↔ nota)
8. Revisor de letras
9. Comprobador de prosodia
10. Calculadora de ingresos por streams

Por cada herramienta: comprobar que se busca → construir → página con texto explicativo → añadir su tarjeta en la portada → publicar → medir. AdSense se solicita con 5 herramientas publicadas.

## Pendiente
- Política de privacidad (RGPD) antes de cualquier formulario. Falta el nombre y el correo de contacto de Enzo.
- Lanzamiento: dominio, quitar noindex/robots, Search Console, cuenta de AdSense, afiliados (solo plugins que no compitan con Lumbra: nada de saturadores ni plugins "de calidez").
- Revisar la marca LUMBRA en la EUIPO (existe una en clase 10, Love Digital Factory SL) antes de registrar.
