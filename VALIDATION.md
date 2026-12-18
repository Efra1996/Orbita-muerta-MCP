# Validación de Órbita muerta (4–6 semanas)

Objetivo: decidir con datos si Helios-9 pasa de proyecto personal a producto
indie, sin invertir antes en más casos ni en pagos.

## Qué ya se mide (desde 2026-12-15)

El servidor deriva métricas de las sesiones guardadas, sin nombres de jugador,
notas ni secretos:

- Partidas iniciadas (`started`) y por día (`startsByDay`)
- Resueltas / fallidas / terminadas y tasa de finalización (`completionRate`)
- Activas y probablemente abandonadas (`staleActive`: activas sin actividad ≥24 h)
- Duración mediana de partidas terminadas
- Progreso medio de pistas, pistas de ayuda usadas y acusaciones por partida

Consulta local (tras `npm run build`):

```bash
npm run metrics
```

Consulta remota: define `METRICS_API_KEY` en el hosting y pide
`GET /metrics` con cabecera `x-api-key`. Sin esa variable, `/metrics`
responde 404; nunca es público. Es una clave distinta de `MCP_API_KEY`:
el juego puede ser abierto para validar y las métricas seguir privadas.

## Umbrales de decisión (del análisis de mercado)

Seguir hacia comercial si en 4–6 semanas se cumple algo como:

- ≥500 partidas iniciadas sin publicidad, o
- ≥40 % de finalización, y
- ≥10 % de jugadores piden otro caso / se apuntan a una lista de espera, o
- ≥3 empresas preguntan por sesiones de equipo.

Los dos primeros ya salen en `/metrics` (`thresholds`). Los dos últimos
**todavía no se miden**: necesitan un canal de feedback/lista de espera
(formulario o correo) enlazado al final de la partida y en la ficha pública.
Sin ese canal, la validación queda ciega justo en la señal de demanda.

## Antes de abrirlo al público

1. Hosting HTTPS con disco persistente para `GAME_DATA_FILE`
   (si el disco es efímero, las métricas se pierden en cada despliegue).
2. `METRICS_API_KEY` definida; `MCP_API_KEY` solo si se quiere cerrar el juego
   (para validar gratis, cerrarlo con clave mata la conversión).
3. Rate limiting / TTL de sesiones: aún pendientes; sin ellos, una URL pública
   abierta es abusable y el JSON de sesiones crece sin límite.
4. Canal de feedback/lista de espera visible al terminar el caso.
5. Ficha en directorios MCP + publicación propia (Threads/Instagram/GitHub)
   con el enlace de conexión y una frase de cómo se juega.

## Lectura semanal sugerida

- ¿Suben los inicios por día o todo fue el pico del lanzamiento?
- ¿La finalización se acerca al 40 %? Si no, ¿dónde se abandona
  (`averageClueProgress` bajo = atasco temprano)?
- ¿Duración mediana dentro de 30–45 min?
- ¿Alguien pide otro caso sin que se lo preguntemos?
