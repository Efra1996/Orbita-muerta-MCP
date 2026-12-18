# Órbita muerta: Protocolo Helios-9 — MCP + MCP Apps

Juego de investigación / escape room en una estación espacial con IA. Tono: suspense sci-fi serio con humor seco de MIRA. Duración objetivo: 30-45 min. El jugador es el oficial de seguridad recién despertado de hibernación.

- **El agente conectado** genera la narrativa y actúa como director de juego.
- **El servidor MCP** valida el caso, bloquea la solución secreta en modo
  híbrido, aplica reglas y persiste sesiones.
- **La MCP App** renderiza componentes personalizados y llama tools
  `app-only` para las acciones del jugador.

## Arquitectura

```text
Jugador ⇄ Host MCP Apps ⇄ Servidor MCP ⇄ Motor + sesiones (JSON)
                ⇅
        Agente narrador / director de juego
```

- Tools del modelo: `start_investigation`, `get_public_state`,
  `present_scene`, `interrogate_suspect`, `record_interrogation`,
  `request_hint`.
- Fase 1 (director + interrogatorios): el estado público incluye
  `director.signals`/`suggestedBeat` (solo estado público, con cooldown) y
  los hilos `interrogations` por sospechoso. El interrogatorio vive en la
  tarjeta del sospechoso: la UI envía la pregunta con instrucción cerrada y
  el agente registra pregunta, respuesta y afirmaciones con
  `record_interrogation`; el brief posterior incluye las afirmaciones
  previas para cazar contradicciones. Reinspeccionar un hotspot devuelve un
  micro-evento de MIRA: ningún clic vacío.
- Tools solo de la App (`visibility: ["app"]`): `get_session_snapshot`,
  `inspect_hotspot`, `submit_puzzle_attempt`, `connect_evidence`,
  `save_note`, `submit_accusation`.
- Recurso UI: `ui://investigation-game/mcp-app.html`
  (`text/html;profile=mcp-app`).
- Recursos: `game://rules`, `game://schemas/case`.
- Prompt: `game_master`.
- Componentes: `StationMap`, `SceneView`, `TerminalLog`, `Timeline`,
  `SuspectGrid`, `EvidenceBoard`, `Inventory`, `CodeLock`,
  `AirlockSequence`, `AccusationForm`, `Notebook`, `ProgressHud`.
- `Timeline`: eventos del caso por tipo/fiabilidad; los ligados a una pista
  se revelan solo al descubrirla. `AirlockSequence`: puzle de orden de pasos
  comprobado en servidor; el orden correcto nunca viaja a la UI.

El agente compone escenas con un DSL JSON cerrado; nunca envía HTML/JS libre.
El estado público nunca incluye la solución ni las etiquetas internas de las
pistas (`suspectIds`/`methodIds`) hasta que el caso se resuelve.

## Modo híbrido de secretos

El agente aporta un `CaseSpec`: mundo, sospechosos con móviles posibles,
métodos, ubicaciones/hotspots, pistas etiquetadas con `suspectIds` y
`methodIds`, objetos y puzles. El servidor:

1. Valida referencias e IDs.
2. Exige que al menos una combinación sospechoso+método tenga ≥2 pistas de
   apoyo (solubilidad mínima).
3. Elige y bloquea culpable, móvil y método usando una semilla.
4. Evalúa la acusación sin revelar qué campo falló. Máximo 3 intentos.

Sin `caseSpec`, `start_investigation` usa el caso temático por defecto
**Órbita muerta: Protocolo Helios-9** (`src/game/helios-case.ts`): la
ingeniera jefa Mara Quintana ha muerto, MIRA ha perdido 17 minutos de
registros y es una sospechosa más. Código del núcleo de MIRA: `1717`.
El caso neutro original queda en `src/game/demo-case.ts` como fixture.
La biblia completa está en `GAME_BIBLE.md`.

## Desarrollo

Requiere Node.js 20+.

```bash
npm install
npm run build
npm test
npm start          # Streamable HTTP en http://localhost:3001/mcp
npm run smoke      # en otra terminal: verifica protocolo, tools, UI y secreto
```

Transporte stdio:

```bash
npm run build
npm run start:stdio
```

Vista previa de la UI sin host MCP (acciones simuladas):

```bash
npx vite --port 5173
# abre http://localhost:5173/mcp-app.html?preview=1
```

## Configuración

| Variable | Uso |
| --- | --- |
| `PORT` | Puerto HTTP (defecto `3001`) |
| `MCP_API_KEY` | Si se define, `/mcp` exige `x-api-key` o `Authorization: Bearer …` |
| `METRICS_API_KEY` | Si se define, habilita `GET /metrics` (validación) solo con esa clave; sin ella, 404 |
| `GAME_DATA_FILE` | Ruta del JSON de sesiones (defecto `data/sessions.json`) |

Para producción multiusuario conviene sustituir el almacén JSON por
PostgreSQL/Redis, añadir OAuth, rate limiting y TTL de sesiones. La interfaz
del motor (`src/game/engine.ts`) ya está separada del transporte y de la UI.

## Docker

```bash
docker build -t investigation-game-mcp .
docker run --rm -p 3001:3001 -e MCP_API_KEY=change-me investigation-game-mcp
```

## Estructura

```text
server.ts               Registro MCP: tools, recurso UI, recursos y prompt
main.ts                 Transporte HTTP (Express) y stdio
src/game/schemas.ts     Esquemas Zod: CaseSpec, escenas, acusación
src/game/engine.ts      Motor determinista y estado público/secreto
src/game/store.ts       Persistencia JSON atómica de sesiones
src/game/helios-case.ts Caso temático por defecto (Helios-9 / MIRA)
src/game/demo-case.ts   Caso neutro de prueba (fixture)
src/ui/main.tsx         Puente MCP Apps (App, tool-result, callServerTool)
src/ui/components.tsx   Componentes personalizados del juego
tests/engine.test.ts    Tests del motor y de no filtración del secreto
scripts/smoke.mjs       Smoke test de protocolo por HTTP
scripts/metrics.mjs     Informe local de validación (`npm run metrics`)
VALIDATION.md           Plan de validación 4–6 semanas y umbrales
TECHNICAL_PLAN.md       Especificación técnica inicial
```

## Límites conocidos del MVP

- Un solo jugador por sesión; sin multijugador en tiempo real.
- Persistencia JSON local; no pensada para concurrencia multi-instancia.
- Autenticación por API key opcional; OAuth queda para despliegue público.
- La compatibilidad visual depende del host MCP Apps; las tools devuelven
  texto + `structuredContent` como fallback sin UI.
