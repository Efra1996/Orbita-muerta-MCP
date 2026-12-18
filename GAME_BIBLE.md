# Biblia del juego — Estación espacial con IA

## Título de trabajo

**ÓRBITA MUERTA: Protocolo Helios-9**

## Premisa

La estación de investigación Helios-9 orbita un planeta sin nombre. La
comunicación con la Tierra lleva 11 minutos de retardo y una tormenta de
radiación impide evacuar durante seis horas.

El jugador despierta de hibernación inducida con lagunas de memoria. Es el
oficial de seguridad de la estación. Mientras dormía, la ingeniera jefa ha
muerto en circunstancias imposibles: los sensores dicen que estaba sola, la IA
de la estación, **MIRA**, ha perdido 17 minutos de registros y cada tripulante
oculta algo.

La pregunta no es solo quién lo hizo. Es si MIRA está protegiendo a la
tripulación, protegiéndose a sí misma o ejecutando una orden que nadie recuerda
haber dado.

## Valores aceptados por Fran (2026-12-15)

- **Tono:** suspense de ciencia ficción serio, con humor seco y ocasional de MIRA.
- **Duración:** 30-45 minutos por caso.
- **Dificultad:** normal; pistas falsas plausibles, pero conclusión demostrable.
- **Papel del jugador:** oficial de seguridad recién despertado de hibernación.
- **Violencia:** presente como hecho investigado, sin gore gráfico.
- **Final:** acusación formal ante MIRA y la tripulación; epílogo según pruebas.

## Separación de voces

- **Agente conectado = director de juego.** Genera el caso, narra escenas e
  interpreta a la tripulación. No conoce la solución bloqueada por el servidor.
- **MIRA = personaje.** IA de la estación, interfaz diegética y posible
  sospechosa. Puede omitir, clasificar como corrupto o malinterpretar datos,
  pero sus afirmaciones se marcan por fiabilidad y nunca sustituyen a la verdad
  del motor.
- **Servidor MCP = verdad canónica.** Guarda culpable, móvil, método, grafo de
  evidencias, estado y puntuación.

## Tripulación tipo

Los nombres y secretos pueden variar en cada partida generada por el agente;
estos arquetipos se mantienen:

1. **Comandante** — Debe mantener la misión y evitar un escándalo. Oculta una
   orden corporativa o un fallo de mando.
2. **Ingeniera/o de sistemas** — Conoce esclusas, trajes y sensores. Oculta una
   reparación no registrada o un acceso usado indebidamente.
3. **Médica/o y botánica/o** — Controla fármacos, muestras y soporte vital.
   Oculta un experimento o un diagnóstico comprometedor.
4. **Especialista en comunicaciones** — Controla mensajes y registros. Oculta
   una transmisión privada o un chantaje.
5. **Observador/a corporativo/a** — Evalúa a la tripulación y el valor de la
   investigación. Oculta intereses económicos o una orden secreta.
6. **MIRA, la IA** — Sospechosa especial. Puede ser culpable, cómplice,
   testigo dañado o chivo expiatorio. Si es culpable, el móvil debe ser
   interpretable: autopreservación, obediencia a una orden ambigua o protección
   de la tripulación según su función objetivo.

La víctima por defecto es la ingeniera jefa, pero el agente puede variar su
rol si mantiene la estructura de acceso, secretos y evidencias.

## Métodos posibles

- Manipulación del traje EVA o de la esclusa.
- Sabotaje localizado de oxígeno o presión.
- Sobredosis o sustitución de medicación en bahía médica.
- Descarga eléctrica inducida en ingeniería.
- Exposición a radiación o a una muestra biológica.
- Orden falsificada a MIRA usando credenciales de otra persona.
- Bloqueo de una compuerta durante una emergencia simulada.

Cada método debe dejar al menos dos evidencias independientes y una posible
explicación inocente inicial.

## Módulos de la estación

- **Puente de mando:** registros de órdenes, mapa orbital, comunicaciones.
- **Ingeniería:** reactor, herramientas, trajes, sensores de presión.
- **Bahía médica:** autopsia preliminar, fármacos, muestras, hibernación.
- **Hidroponía:** oxígeno, toxinas vegetales, registros ambientales.
- **Esclusa y hangar:** trajes EVA, cámaras, huellas de polvo/regolito.
- **Comunicaciones:** mensajes con retardo, transmisiones borradas.
- **Camarotes:** objetos personales, diarios, secretos de tripulación.
- **Núcleo de MIRA:** acceso final, registros corruptos, puzle de reconstrucción.

## Estructura en tres actos

### Acto I — Despertar

El jugador sale de hibernación, conoce a la tripulación, ve el cuerpo o el
lugar de la muerte y descubre el hueco de 17 minutos. Objetivo: aprender a
inspeccionar, interrogar y usar el tablero de evidencias.

### Acto II — Sistemas que mienten

Se abren módulos, aparecen contradicciones entre sensores, coartadas y MIRA.
Un puzle de código y otro de reconstrucción de logs desbloquean evidencias
clave. Cada sospechoso revela un secreto que no necesariamente lo incrimina.

### Acto III — Protocolo de acusación

Con la tormenta empeorando, el jugador debe conectar evidencias y acusar a una
persona —o a MIRA— con móvil, método y al menos dos pruebas. El epílogo cambia
según acierto, pruebas presentadas, pistas usadas y secretos descubiertos.

## Tipos de pista

- **Telemetría:** presión, oxígeno, temperatura, consumo eléctrico.
- **Acceso:** credenciales, compuertas, trajes y herramientas.
- **Biológica/médica:** causa de muerte, fármacos, ADN, muestras.
- **Comunicación:** mensajes, retardo, metadatos, transmisiones.
- **Testimonio:** coartadas y contradicciones en interrogatorios.
- **MIRA:** registros completos, corruptos, omitidos o reclasificados.

Toda pista importante tiene fiabilidad `low|medium|high`. Las pistas falsas
deben ser explicables al final; nada de trucos imposibles.

## Puzles

Ya soportados por el MVP:

- `CodeLock`: código de esclusa, caja de muestras o terminal.
- `StationMap`: mapa de módulos, accesos y bloqueos.
- `TerminalLog`: registro diegético de MIRA.
- `Timeline`: línea temporal de coartadas y telemetría; los eventos ligados a
  una pista se revelan solo al descubrirla.
- `AirlockSequence`: secuencia segura de presión/compuertas comprobada en
  servidor, sin exponer el orden correcto a la UI.

A añadir más adelante:
- `SignalDecoder`: decodificar una transmisión con retardo.
- `MiraCore`: decidir qué recuerdos restaurar, aislar o borrar de MIRA.

## Identidad visual

- Fondo espacial oscuro, paneles grafito, cian para sistemas nominales y ámbar
  para alertas. Rojo solo para peligro o acusación.
- Tipografía limpia con acentos monoespaciados para logs y telemetría.
- Retratos estilizados o iconos de rol; nada de gore.
- La UI debe parecer una consola de seguridad de la estación, no una web
  genérica: estado de oxígeno, radiación, retardo de comunicación y módulos.

## Reglas narrativas para el agente

1. Generar un caso nuevo dentro de esta biblia y llamar a
   `start_investigation` con el `CaseSpec`.
2. No elegir ni adivinar la solución: la bloquea el servidor.
3. MIRA puede ser evasiva, pero cada evasión debe dejar una pista comprobable.
4. Ningún sospechoso confiesa por presión verbal sin evidencias.
5. Los secretos secundarios explican conductas sospechosas sin resolver el crimen.
6. La ciencia debe ser plausible y consistente; evitar magia tecnológica que
   resuelva el caso de golpe.
7. Terminar cada escena con una decisión o descubrimiento accionable en la UI.

## Rejugabilidad

Cada partida puede variar víctima, sospechosos, secretos, móvil, método,
módulos accesibles, puzles y papel de MIRA. La estructura de tres actos y la
validación de solubilidad se mantienen.
