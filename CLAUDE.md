# BRAIN: contexto para Claude Code

Panel personal de Christian que reúne sus proyectos y su día a día. Idioma de trabajo y de la interfaz: **castellano**. Uso y datos: `README.md`.

## Reglas

- Sin dependencias ni compilación: módulos ES servidos tal cual.
- **Comparte dominio con sus otras apps** (`christianvr57-jpg.github.io`): todo lo propio lleva el prefijo `brain` (IndexedDB, localStorage, cachés). Nunca `localStorage.clear()` ni borrar cachés ajenas.
- Los datos de otras apps solo se leen. Única excepción: `prepararSeccion` (`js/catalogo.js`) cambia la última sección abierta del planificador financiero.
- El código es público: nada personal en él, ni nombres de proyectos de trabajo, privados o que solo funcionan en el PC. Esos se añaden desde Ajustes.
- El texto del usuario entra siempre con `h()` (`js/ui.js`), nunca con `innerHTML`. Las direcciones pasan por `urlSegura`.
- Cada registro lleva `at`; de eso dependen las copias y la sincronización (`js/sinc.js`). Para borrar, `D.borrar` (deja una marca): nunca quitar el registro sin más, o volvería desde otro dispositivo.
- Al añadir un archivo JS, súmalo a `ARCHIVOS` en `sw.js`.

## Diseño

Fondo gris frío, texto en tinta y color solo en los paneles (bloques planos con un dibujo geométrico en `FORMAS`). El primer panel se ve grande. Comprobar en 375 px y en claro y oscuro.
