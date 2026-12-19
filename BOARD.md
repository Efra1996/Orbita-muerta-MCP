# BOARD — Órbita muerta: Protocolo Helios-9

Pizarra de coordinación multiagente. Fran orquesta; cada IA lee este archivo antes de trabajar y deja su resumen al terminar. Muse mantiene el tablero actualizado.

## Roles

- **Fran** — orquestador. Decide, aprueba y mueve las piezas entre IAs.
- **Muse** — constructor y secretario. Programa, despliega (Render), sube a GitHub, mantiene este tablero y recuerda el estado entre sesiones.
- **Claude** — cliente de pruebas. Único cliente móvil que renderiza las MCP Apps del juego; prueba partidas reales y critica lo que ve.
- **Codex / ChatGPT** — taller local. Programa con Fran en su ordenador, donde el MCP también renderiza.
- **Gemini** — investigación. Mercado, competencia, documentos largos.

## Estado

- Juego desplegado en Render: https://orbita-muerta.onrender.com/mcp (sin autenticación, solo para pruebas).
- Fase 1 implementada: dashboard con navegación libre, interrogatorios dentro de la tarjeta de cada sospechoso con memoria, director de tensión, micro-recompensas al reinspeccionar.
- Repo público como portfolio; documentos internos fuera del HEAD.

## En curso

- [ ] Claude: conectar el MCP en cuenta personal gratuita y jugar una partida en el móvil. Informar: ¿renderiza el dashboard? ¿el interrogatorio en tarjeta funciona? ¿el modelo registra cada respuesta?
- [ ] Fran + Codex: probar la fase 1 renderizada en local.

## Siguiente (fase 2, pendiente de decisión de Fran)

- Valoración de la teoría del jugador por la IA sobre estado público (nunca contra el secreto: sería un oráculo).
- Casos generados adaptativos validados por el servidor.
- Caso diario con racha suave.

## Bloqueado

- ChatGPT Business: el administrador del workspace no permite conectar MCP personalizados.
- Decisiones de Fran pendientes: feedback de casi-acierto al acusar (2 de 3) y si acusar con menos de 2 pistas quema intento o se rechaza.

## Segundo proyecto: profesor virtual de inglés (idea de Fran, 2026-12-19)

MCP con MCP Apps: el modelo conectado da las lecciones personalizadas (intereses, series, deportes del alumno); el servidor pone componentes interactivos genéricos que el modelo combina en una tarjeta, memoria de progreso y evaluación determinista.

- Diferencial: memoria real de progreso (fallos, estructuras dominadas, racha, nivel medido por ejercicios), componentes interactivos con corrección del servidor y guiones de conversación para practicar speaking con tema dado.
- Cliente objetivo: Claude primero (ChatGPT Business no permite MCP propios sin administrador).
- Límites honestos: la voz la pone el cliente, no la tarjeta; el MCP aporta el guion. Nada de diálogos literales de series (copyright): estilo e inspiración.
- Estado: idea aceptada como segundo proyecto del equipo. Pendiente: diseño de componentes y MVP.

## Registro

- 2026-12-19 — Muse: tablero creado. Despliegue en Render verificado (/health OK, /mcp sin clave).
