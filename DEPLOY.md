# Despliegue y prueba en clientes MCP

## 1. Local (HTTP)

```bash
npm install
npm run build
npm start
# MCP:    http://localhost:3001/mcp
# Salud:  http://localhost:3001/health
npm run smoke
```

## 2. Probar la vista con el host de referencia (basic-host)

El `basic-host` del repositorio oficial `modelcontextprotocol/ext-apps`
renderiza la MCP App en un iframe sandboxed, igual que un host real:

```bash
git clone https://github.com/modelcontextprotocol/ext-apps.git
cd ext-apps/examples/basic-host
npm install
SERVERS='["http://localhost:3001/mcp"]' npm start
# Abrir http://localhost:8080, elegir el servidor y la tool start_investigation
```

También puedes inspeccionar el servidor con MCP Inspector:

```bash
npx @modelcontextprotocol/inspector --cli http://localhost:3001/mcp \
  --transport http --method tools/list
```

## 3. Cliente local por stdio (Claude Desktop / VS Code)

Compila primero (`npm run build`) y apunta el cliente al entrypoint stdio.
Ejemplo para Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "orbita-muerta": {
      "command": "node",
      "args": ["/ruta/al/proyecto/dist-server/main.js", "--stdio"],
      "env": { "GAME_DATA_FILE": "/ruta/al/proyecto/data/sessions.json" }
    }
  }
}
```

Ejemplo para VS Code (`.vscode/mcp.json`):

```json
{
  "servers": {
    "orbita-muerta": {
      "type": "stdio",
      "command": "node",
      "args": ["${workspaceFolder}/dist-server/main.js", "--stdio"]
    }
  }
}
```

O por HTTP local en VS Code: `"type": "http", "url": "http://localhost:3001/mcp"`.

## 4. Despliegue público (HTTPS)

Un host remoto (Claude.ai, ChatGPT en modo desarrollador) necesita una URL
HTTPS pública terminada en `/mcp`. Opciones:

### Manufact (hosting específico de MCP)

Conecta tu cuenta de Manufact desde Muse y despliega este repositorio;
Manufact sirve el servidor y te da la URL MCP pública. Configura:

- Comando de build: `npm install && npm run build`
- Comando de arranque: `npm start`
- Variables: `METRICS_API_KEY` (para ver `/metrics`), `GAME_DATA_FILE` en disco
  persistente si la plataforma lo ofrece. `MCP_API_KEY` solo si quieres cerrar
  el juego; para validar gratis, una clave en `/mcp` mata la conversión.

### Docker en cualquier VPS / Fly.io / Railway / Render

El `Dockerfile` incluido compila UI + servidor y expone el puerto 3001
(o `PORT` si la plataforma lo inyecta).

```bash
docker build -t orbita-muerta .
docker run -p 3001:3001 -e MCP_API_KEY=tu-clave -v helios-data:/app/data orbita-muerta
```

Ponlo detrás de HTTPS (proxy inverso o el TLS de la plataforma) y usa
`https://tu-dominio/mcp` como URL del conector remoto.

### Túnel temporal para probar

```bash
npx cloudflared tunnel --url http://localhost:3001
# Añade https://<nombre>.trycloudflare.com/mcp en el host remoto
```

La URL del túnel cambia en cada arranque; sirve para probar, no para publicar.

## 5. Seguridad antes de publicar

- Define `MCP_API_KEY` y envíala como `Authorization: Bearer <clave>`
  (o `x-api-key`). Sin ella, cualquiera con la URL puede jugar.
- Para un lanzamiento público real: OAuth 2.1, rate limiting, TTL de sesiones
  y persistencia en PostgreSQL/Redis en lugar del JSON local.
- El estado público nunca incluye la solución ni los códigos/secuencias de
  los puzles; verificado por tests.

## 6. Cómo jugar desde el cliente

Pide al agente algo como:

> Usa el prompt `game_master` del servidor Órbita Muerta y empieza una
> partida nueva de Protocolo Helios-9. Narra la escena inicial y deja que
> yo investigue con la interfaz.

El agente llama a `start_investigation`, la vista se renderiza en el chat y
los clics (inspeccionar, puzles, acusación) van por tools app-only al servidor.

## Firebase / Google Cloud Run

Sí, pero no con Firebase Hosting a secas: Hosting sirve contenido estático.
La ruta correcta es **Cloud Run** (el mismo proyecto de Google/Firebase)
ejecutando el `Dockerfile`, y opcionalmente Firebase Hosting delante con
rewrites para tener un dominio `*.web.app` bonito.

```bash
gcloud run deploy orbita-muerta \
  --source . \
  --region europe-west1 \
  --allow-unauthenticated \
  --max-instances 1 \
  --set-env-vars GAME_DATA_FILE=/tmp/sessions.json
# URL resultante: https://orbita-muerta-<hash>-ew.a.run.app/mcp
```

Con el `firebase.json` incluido, `firebase deploy --only hosting` enruta
`/mcp` y `/health` de tu dominio de Hosting al servicio de Cloud Run.

Avisos importantes:

- `--max-instances 1` es necesario mientras las sesiones vivan en un JSON
  local: con varias instancias, cada una tendría partidas distintas.
- El disco de Cloud Run es efímero: al reiniciar la instancia se pierden
  las sesiones en curso. Para validación es aceptable; para producción,
  mueve el store a Firestore (encaja con Firebase) o a PostgreSQL.
- Cloud Functions for Firebase también puede ejecutar Express, pero exige
  reestructurar el entrypoint y tiene el mismo problema de estado; Cloud
  Run reutiliza el Dockerfile tal cual.
- Requiere proyecto de Google Cloud con facturación activada (plan Blaze
  en Firebase), aunque el tráfico de validación probablemente entre en la
  capa gratuita de Cloud Run.
- Define `MCP_API_KEY` y `METRICS_API_KEY` como variables/secretos si no
  quieres el endpoint abierto.

## Render (gratis, sin tarjeta) — para probar en Claude móvil

Firebase/Cloud Run exige facturación (Blaze). Render free no pide tarjeta:
750 h/mes, HTTPS incluido y despliegue desde repo Git con el `Dockerfile`.
El `render.yaml` incluido lo deja configurado (plan free, región Frankfurt,
health check en `/health`, claves generadas automáticamente).

1. Sube el proyecto a un repo de GitHub (privado vale).
2. En Render: New → Blueprint → conecta el repo. Despliega solo.
3. Copia la URL resultante: `https://orbita-muerta.onrender.com/mcp`.
4. En claude.ai (web): Customize → Connectors → Add custom connector,
   pega la URL, elige «No sign-in» y añade en Request headers
   `x-api-key` con el valor de `MCP_API_KEY` del dashboard de Render.
   Si tu diálogo no muestra Request headers, borra `MCP_API_KEY` en
   Render: el endpoint queda abierto para quien conozca la URL.
5. Abre la app de Claude en el móvil y juega.

Avisos del plan free:

- Se duerme tras 15 min sin tráfico y tarda ~1 min en despertar. Antes de
  añadir el conector o empezar partida, abre
  `https://orbita-muerta.onrender.com/health` y espera a que responda;
  si Claude intenta conectar con el servicio dormido, puede dar timeout.
- Disco efímero: si se duerme o se redespliega, las partidas en curso se
  pierden. Mientras juegas hay tráfico y no se duerme.
- Una sola instancia: eso, con el JSON local, es justo lo que necesitamos.
