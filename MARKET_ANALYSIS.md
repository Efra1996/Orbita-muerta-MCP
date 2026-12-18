# Análisis de mercado — Órbita muerta (MCP Apps)

Fecha: 2026-12-15. Fuentes web consultadas ese día; las cifras de
marketplaces y directorios cambian rápido y algunas proceden de los propios
marketplaces, así que deben leerse como orientación, no como auditoría.

## Veredicto

**Potencial comercial real, pero de nicho indie, no de startup escalable
sin más.** La recomendación es tratarlo como producto freemium pequeño con
validación barata: publicar gratis el caso Helios-9, medir finalización y
repetición, y monetizar solo si hay tracción, con packs de casos y una vía
B2B (team building / formación). Como proyecto personal ya es valioso como
portfolio MCP Apps; como negocio, su techo probable sin marketing es de
ingresos complementarios, no un salario.

## ¿Existe ya algo similar?

### Juegos MCP / MCP Apps

Sí hay juegos MCP, pero casi todos son demos de tablero gratuitas:
tres en raya multijugador dentro del chat, ajedrez/Go/Connect Four contra
el modelo, servidores de juegos clásicos para agentes. Son pruebas de
concepto técnicas, sin narrativa, sin monetización visible y sin motor de
misterio. No se encontró un juego de investigación narrativo con
componentes MCP Apps, solución secreta bloqueada en servidor y casos
generados por el agente. Esa combinación es hoy diferenciadora.

### Juegos de asesinato con IA (fuera de MCP)

Aquí sí hay competencia seria y creciente:

- Apps y web freemium de interrogatorio a sospechosos IA (p. ej. Perdify,
  Krimi, DETECTIVE.OS, Arsenic): varios gratuitos o freemium, algunos con voz.
- Juegos de pago en Steam con personajes IA (~20 $).
- Medios y estudios entrando: The Atlantic lanzó un misterio generativo con
  IP conocida para suscriptores; Wolf Games levantó 4 M$ para misterios
  diarios generados con IA, free-to-play con compras.

Conclusión: la demanda del género existe y hay dinero entrando, pero el
usuario ya puede jugar gratis a cosas parecidas fuera del chat. Tu ventaja
no es «misterio con IA», es **jugar dentro de la conversación** con una
interfaz de consola y un motor que garantiza un caso resoluble y justo
(el agente narra pero no conoce la solución).

### Escape rooms digitales (referencia de precio)

Los escape rooms online de autor se venden a pago único por partida/grupo:
~12,99 € por juego completo (1-4 jugadores), packs de 12 salas ~29,99 €,
aventuras sueltas ~19,99 €, con primera sala gratis como gancho. Es el
ancla de precio que un jugador entiende para 30-90 minutos de misterio.

## Monetización de servidores MCP hoy

- El protocolo MCP no incluye pagos; hay que ponerlos fuera: marketplace,
  suscripción propia con OAuth/API key, o cobro por llamada.
- Marketplaces como MCPize o Apify se quedan ~20 % y gestionan hosting y
  cobro; cobrar por tu cuenta con Stripe deja ~95 %, pero asumes impuestos,
  soporte y reembolsos.
- Los directorios grandes (Glama ~145 000 servidores listados, mcp.so
  ~21 000) dan descubrimiento pero están saturados de herramientas de
  productividad; un juego se pierde entre ellas sin marketing propio.
- En ChatGPT, la monetización de bienes digitales/suscripciones dentro de
  la app sigue restringida en esta fase; el modelo asumido es que el MCP
  sea la puerta a un servicio que ya cobras fuera.

Implicación: no esperes que un marketplace MCP te traiga jugadores que
paguen. El canal realista es tu propia audiencia/comunidad + directorios
como escaparate gratuito.

## Modelo de negocio recomendado

1. **Gratis:** caso Helios-9 completo (es tu demo y tu escaparate MCP Apps).
2. **Packs de casos:** 4,99-9,99 € por pack de 3 casos temáticos
   (mansión, tren, base lunar) o «temporada» de 6 casos por 14,99 €.
   Pago único, sin suscripción: encaja con el género.
3. **B2B team building / formación:** licencia por sesión de equipo
   (29-99 €) o pack empresa. Es donde un misterio de 45 min vale más que
   en consumo, y donde la IA como directora de juego ahorra un facilitador.
4. **Open core opcional:** motor abierto para ganar adopción MCP y casos
   premium cerrados. Solo si buscas comunidad, no ingresos directos.

Escenarios orientativos (brutos, antes de comisiones ~20 %):

| Escenario | Jugadores/mes | Conversión | Ticket | Ingreso/mes |
|---|---:|---:|---:|---:|
| Nicho sin marketing | 1 000 | 3 % | 7,99 € | ~240 € |
| Comunidad pequeña | 10 000 | 4 % | 7,99 € | ~3 200 € |
| B2B inicial | 20 equipos | — | 49 € | ~980 € |

## Riesgos

- **Descubrimiento:** sin audiencia, el marketplace no vende por ti.
- **Dependencia de hosts:** Claude/ChatGPT/VS Code controlan el render de
  MCP Apps y las reglas de monetización; pueden cambiar.
- **Calidad narrativa variable:** el agente genera la historia; un mal
  modelo puede arruinar un caso aunque el motor sea justo.
- **Contenido:** un solo caso se agota en 45 min; el negocio es producir
  casos, no el motor.
- **Soporte y legal:** pagos, IVA digital en la UE, privacidad de sesiones.

## Validación barata antes de invertir más

Publicar gratis (Manufact o VPS) y listar en directorios. Seguir con la
vía comercial solo si en 4-6 semanas se cumple algo como:

- ≥ 500 partidas iniciadas sin pagar publicidad, o
- ≥ 40 % de finalización del caso, y
- ≥ 10 % de jugadores piden otro caso / se apuntan a una lista de espera, o
- ≥ 3 empresas preguntan por sesiones de equipo.

Si no se cumple, queda como proyecto personal/portfolio excelente:
demuestra MCP Apps, motor determinista y diseño de componentes, que es
exactamente lo que un cliente o empleador de MCP quiere ver.

## Fuentes principales

- Monetización MCP: guías de MCPize, o11 y comparativas de marketplaces
  (diciembre 2026).
- Directorios: Glama, mcp.so, PulseMCP, Smithery (conteos diciembre 2026).
- Competencia IA: comparativas de juegos de asesinato con IA (2026),
  TechCrunch sobre Wolf Games, Kotaku sobre el juego de The Atlantic.
- Precios escape room digital: Escape & Chill, Couch Escape, Escape Maison.
- Juegos MCP existentes: listados de Glama/LobeHub (tres en raya, ajedrez,
  arena de juegos) revisados en diciembre 2026.
