# BRAIN

Panel personal diario: se abre cada día, enseña qué toca hoy y da paso a todas las apps y proyectos de Christian.

- **Panel**: la fecha, la semana con la sesión de cada día, un bloque por proyecto, las tareas de hoy y el diario.
- **Entrar en un proyecto**: se abre dentro de BRAIN con una barra de su color para volver o saltar a otro. El botón de la derecha lo abre en otra pestaña.
- **Diario**: el año entero, una casilla por día. Cada día reúne lo escrito, las tareas hechas, el entreno y la comida registrada.
- **Ajustes**: añadir proyectos, ordenarlos, cambiar nombre y color, ocultarlos, tema y copias de seguridad.

Web estática (HTML, CSS y JS, sin dependencias ni compilación), instalable en el móvil y con uso sin conexión.

## Probarla en este PC

```
node tools/servir.mjs
```

y abrir <http://localhost:8790>. Pruebas: `npm test`.

## Paneles de serie

| Panel | Qué abre |
|---|---|
| Entrenador personal | `mi-planning` |
| Inversiones y Gastos | `planificador-financiero`, en su sección Inversiones o Presupuesto |
| Casa, Cocina y Calendario | los módulos de `coffee-make` |
| Vigilabebé | `camara-bebe` |
| openHybrid | `openhybrid` |

Para añadir uno: **Ajustes › Añadir proyecto** (se guarda solo en ese navegador) o una entrada en `js/catalogo.js` (sale en todos los dispositivos, pero el archivo es público al publicar la web). Los proyectos que solo funcionan en el PC, como los de `127.0.0.1`, van por Ajustes.

## Dónde debe publicarse

En `https://christianvr57-jpg.github.io/brain/`, la misma web que las demás apps. Solo ahí funcionan estas dos cosas, porque dependen de compartir dominio:

- ver qué entrenos se han marcado como hechos en `mi-planning`;
- abrir el planificador financiero directamente en Inversiones o en Presupuesto.

## Datos

- Diario, tareas y paneles: IndexedDB `brain`, en cada navegador. Al recuperar una copia gana lo más reciente de cada cosa.
- Sincronización (opcional, Ajustes › Sincronización): con el repositorio **privado** `brain-datos`, un archivo por año de diario y de tareas y otro con los paneles. Van sin cifrar: los puede leer quien tenga acceso a esa cuenta de GitHub. El historial de commits guarda las versiones anteriores.
  - Cada dispositivo necesita una clave de GitHub (*fine-grained token*) limitada a `brain-datos` con *Contents: Read and write*. Se queda en ese navegador.
  - Si el mismo día se escribe en dos sitios sin conexión, se conservan los dos textos. En tareas y paneles gana el último cambio.
  - El tema y la fecha de la última copia son de cada dispositivo.
- Entreno y comida: se leen de los JSON que publica `mi-planning` (`data/plan-dias.json` y `data/diario.json`). BRAIN no los modifica.
- Finanzas: BRAIN no lee ninguna cifra, porque están cifradas con la contraseña de cada perfil.
- En iPhone, una app instalada en la pantalla de inicio guarda sus datos aparte de Safari y de las demás: lo registrado en «Mi planning» instalada no aparece al abrirla dentro de BRAIN, y al revés.
