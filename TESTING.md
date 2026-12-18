# Pruebas — Órbita muerta

## Automático (equivale a la lista manual de MCP Inspector)

```bash
npm install
npm run build
npm run check:inspector   # 34 comprobaciones, levanta su propio servidor
npm test                  # tests unitarios del motor y métricas
```

`check:inspector` cubre: descubrimiento (12 tools, 6 app-only, 3 resources,
MIME de la UI, prompt `game_master`), partida base sin fuga de la solución,
inspección idempotente y micro-evento al reinspeccionar, timeline, puzles
(código y esclusa), conectar evidencias, notas, interrogatorio con registro
en tarjeta (`record_interrogation` idempotente, brief con afirmaciones
previas, señales del director sin secreto), pista con coste, escenas válidas
e inventadas, errores limpios (sesión falsa, CaseSpec inválido) y
acusaciones.

Ojo: acusar con menos de 2 pistas de apoyo **no** se rechaza por adelantado;
cuenta como intento fallido. A los 3, la partida pasa a `failed`.

Para probar contra un servidor ya en marcha: `MCP_URL=http://127.0.0.1:3001/mcp npm run check:inspector`.

## Manual en MCP Inspector

Lo que el script no prueba: que la pestaña Apps renderice la interfaz y que
los clics llamen a las tools app-only, que el interrogatorio en tarjeta se
vea bien en Codex, ni que Claude/Codex narren sin inventarse pistas y
registren cada interrogatorio. Eso se mira en Inspector y en el cliente real.
