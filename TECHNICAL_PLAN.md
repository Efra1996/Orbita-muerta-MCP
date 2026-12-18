# MCP Apps — Juego de investigación / escape room

## Objetivo técnico

Crear un servidor MCP con una MCP App interactiva. El agente conectado actúa como
director de juego y narrador; el servidor MCP actúa como motor determinista y
autoridad del estado. La interfaz usa componentes personalizados, pero el agente
no envía HTML/JS arbitrario: compone escenas con un DSL JSON validado.

## Principio de diseño

- **Agente:** crea/adapta la narrativa, describe escenas, interpreta sospechosos
  y reacciona a las acciones del jugador.
- **Servidor MCP:** valida el caso, guarda secretos, aplica reglas, controla
  pistas/inventario/progreso, resuelve puzles y acusaciones y persiste sesiones.
- **MCP App:** renderiza componentes, captura clics/formularios y llama tools
  `app-only` para acciones del jugador.
- **Fallback:** si el host no soporta MCP Apps, las tools devuelven texto y
  `structuredContent` suficientes para jugar por chat.

## Stack propuesto

- TypeScript + Node.js
- `@modelcontextprotocol/ext-apps` (server + App/react)
- SDK MCP TypeScript v2 (`@modelcontextprotocol/server`, `client`, `node`,
  `express` según transporte)
- React + Vite + single-file bundle para el recurso `ui://`
- Zod para esquemas de tools, caso, escenas y componentes
- SQLite para MVP local; PostgreSQL/Redis si se publica multiusuario
- Vitest para motor/esquemas, cliente MCP para integración y Playwright para UI
- Docker para despliegue HTTP

## Tools visibles para el modelo

- `start_investigation`: crea sesión desde parámetros o un `CaseSpec` generado
  por el agente. Devuelve solo estado público.
- `get_public_state`: escena, sospechosos, pistas descubiertas, inventario,
  objetivos y progreso. Nunca devuelve la solución.
- `present_scene`: valida y publica una escena declarativa compuesta por el
  agente con componentes permitidos.
- `record_narrative_beat`: registra hechos públicos narrados para mantener
  continuidad y evitar contradicciones.
- `interrogate_suspect`: devuelve hechos que el sospechoso puede revelar,
  mentiras permitidas y límites de conocimiento para que el agente rolee.
- `request_hint`: calcula una pista según progreso sin revelar la solución.
- `finish_investigation`: cierra/resume la partida tras la resolución.

## Tools solo para la App (`visibility: ["app"]`)

- `inspect_hotspot`
- `collect_evidence`
- `use_inventory_item`
- `submit_puzzle_attempt`
- `connect_evidence`
- `save_note`
- `submit_accusation`
- `get_session_snapshot`

Estas tools evitan que cada clic tenga que pasar por el modelo y permiten que
la comprobación de la acusación ocurra en servidor sin exponer el secreto en UI.

## Recursos y prompts MCP

- `ui://murder-mystery/app.html`: HTML empaquetado de la MCP App.
- `game://rules`: reglas del juego y contrato narrativo.
- `game://schemas/case`: esquema del caso.
- `game://schemas/scene`: esquema de componentes/escenas.
- Prompt `game_master`: instrucciones para crear casos solubles, no filtrar la
  solución, mantener continuidad y usar las tools correctamente.

## Componentes personalizados

Registro cerrado de componentes, versionado y validado:

- `SceneView`: imagen/fondo, descripción, hotspots y salidas.
- `RoomMap`: mapa de estancias, bloqueos y progreso.
- `SuspectCard` / `SuspectGrid`: retrato, estado, coartada e interrogatorio.
- `EvidenceBoard`: tablero de pistas con conexiones arrastrables.
- `ClueCard`: evidencia, origen, fiabilidad y relaciones.
- `Inventory`: objetos, inspección y uso combinado.
- `Timeline`: eventos, huecos y contradicciones.
- `Notebook`: notas del jugador persistentes.
- `InterrogationPanel`: preguntas, respuestas y presión/credibilidad.
- Puzles: `CodeLock`, `CipherWheel`, `PatternLock`, `SafeDial`,
  `DocumentViewer`, `AudioPlayer`, `PhotoInspector`.
- `AccusationForm`: culpable, móvil, arma/método y cadena de pruebas.
- `ProgressHud`: tiempo, puntuación, pistas, errores y objetivos.

Ejemplo de escena declarativa:

```json
{
  "sceneId": "library",
  "layout": "investigation",
  "components": [
    { "type": "SceneView", "props": { "title": "...", "hotspots": [] } },
    { "type": "EvidenceBoard", "props": { "clueIds": ["clue-1"] } },
    { "type": "Inventory", "props": {} }
  ]
}
```

## Modelo de caso y secretos

Modos posibles:

1. **Agente autor:** el agente envía el caso completo, incluida solución. El
   servidor la separa y nunca la manda a la UI. Es flexible, pero el agente la
   conoce y podría filtrarla.
2. **Servidor autor:** el servidor genera culpable, móvil, método y grafo de
   pruebas desde plantillas/semilla. El agente solo narra hechos públicos. Es
   más justo y reproducible, pero menos libre.
3. **Híbrido recomendado:** el agente crea mundo, sospechosos y posibles
   móviles/métodos; el servidor elige y bloquea la solución, genera/valida el
   grafo de evidencias y entrega al agente solo información pública o parcial.

El motor debe comprobar solubilidad: cada conclusión necesaria tiene al menos
una ruta de evidencias, los puzles tienen solución única o criterios claros y
la acusación se evalúa por culpable + móvil + método + pruebas.

## Estado y persistencia

- `sessionId` opaco, versión de estado y registro de eventos.
- Concurrencia optimista para evitar acciones duplicadas o fuera de orden.
- Idempotency keys en acciones de la App.
- TTL y reanudación de partida.
- Separación estricta entre `publicState`, `agentState` y `secretState`.
- Logs sin secretos ni datos personales innecesarios.

## Seguridad

- Nada de HTML/JS generado por el agente dentro de la App.
- CSP restrictiva; orígenes externos declarados explícitamente.
- Validación Zod en servidor de todo input del modelo y de la UI.
- OAuth/API key para despliegue remoto; secretos fuera del repo.
- Rate limits, límites de tamaño y timeouts.
- La UI se trata como cliente no confiable: el servidor recalcula resultados.

## Alcance que puedo construir aquí

- Repositorio completo del MVP: servidor MCP, motor, UI React, componentes,
  esquemas, prompts, tests, Docker y documentación.
- Transporte stdio para desarrollo local y Streamable HTTP para remoto.
- Simulador/host de pruebas y cliente MCP para verificar tools/resources/UI.
- Conexión del MCP remoto a Muse como conector personalizado para usar sus
  tools, con credenciales por flujo seguro si hacen falta.
- Iteración sobre gameplay, accesibilidad, responsive y fallback sin UI.

## Límites / decisiones externas

- No puedo garantizar que todos los hosts rendericen MCP Apps igual; hay que
  probar en el cliente destino. WhatsApp no es el host de renderizado de la App.
- Publicarlo en internet requiere hosting/dominio y credenciales del usuario.
- Arte, audio o vídeo finales pueden generarse o integrarse, pero conviene
  definir estilo, derechos y presupuesto.
- Multijugador en tiempo real, voz y ranking global son posibles, pero añaden
  infraestructura y moderación; no deberían entrar en el primer MVP.
- La narrativa del agente se puede constreñir y validar, pero no hacer
  matemáticamente infalible; por eso las reglas y secretos viven en servidor.

## MVP técnico sugerido

1. Una sesión individual reanudable.
2. Caso híbrido generado por el agente y validado por servidor.
3. Cinco componentes: `SceneView`, `SuspectGrid`, `EvidenceBoard`,
   `Inventory` y `AccusationForm`, más un puzle `CodeLock`.
4. Tools modelo/app-only, fallback de texto y tests de protocolo.
5. Despliegue local + HTTP en Docker.
