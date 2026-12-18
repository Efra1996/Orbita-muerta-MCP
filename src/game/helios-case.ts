import type { CaseSpec } from "./schemas.js";

/**
 * Default themed case: ÓRBITA MUERTA — Protocolo Helios-9.
 * The connected agent can still supply a fresh CaseSpec per game; this case
 * makes the MVP playable out of the box and encodes the agreed theme:
 * serious sci-fi suspense, 30-45 min, player = security officer waking from
 * hibernation, MIRA the station AI as a special suspect.
 */
export const heliosCase: CaseSpec = {
  title: "Órbita muerta: Protocolo Helios-9",
  premise:
    "Despiertas de hibernación en la estación Helios-9. Eres el oficial de seguridad. La ingeniera jefa, Mara Quintana, ha muerto mientras dormías; los sensores dicen que estaba sola y MIRA, la IA de la estación, ha perdido 17 minutos de registros. Una tormenta de radiación impide evacuar durante seis horas y la Tierra responde con 11 minutos de retardo.",
  objective:
    "Descubre quién mató a Mara Quintana, por qué y cómo. Acusa con al menos dos pruebas antes de que la tormenta fuerce el protocolo de emergencia.",
  suspects: [
    {
      id: "commander",
      name: "Elena Vidal",
      role: "Comandante",
      description: "Fría bajo presión. Su prioridad es que la misión sobreviva, aunque la verdad no.",
      alibi: "Dice que estaba en el puente revisando la trayectoria durante la tormenta.",
      possibleMotives: [
        "Evitar que Mara denunciara una orden corporativa ilegal",
        "Proteger la misión y su mando tras un fallo grave",
      ],
    },
    {
      id: "systems",
      name: "Iker Sanz",
      role: "Ingeniero de sistemas",
      description: "Conoce cada compuerta, traje y sensor. Lleva días sin dormir bien.",
      alibi: "Dice que estaba reparando un colector en ingeniería, sin testigos.",
      possibleMotives: [
        "Ocultar una reparación no registrada que puso en riesgo la estación",
        "Impedir que Mara lo apartara del servicio por negligencia",
      ],
    },
    {
      id: "medic",
      name: "Noa Ferrer",
      role: "Médica y botánica",
      description: "Controla bahía médica, fármacos e hidroponía. Habla de las plantas como si fueran tripulación.",
      alibi: "Dice que estaba calibrando el soporte vital en hidroponía.",
      possibleMotives: [
        "Ocultar un experimento biológico no autorizado",
        "Proteger a un paciente cuyo diagnóstico Mara había descubierto",
      ],
    },
    {
      id: "comms",
      name: "Rafael Ortiz",
      role: "Especialista en comunicaciones",
      description: "Gestiona el enlace con la Tierra y, según él, también los secretos de todos.",
      alibi: "Dice que estaba retransmitiendo telemetría y no se movió de comunicaciones.",
      possibleMotives: [
        "Impedir que Mara revelara una transmisión privada comprometedora",
        "Cobrar por filtrar datos de la misión a un tercero",
      ],
    },
    {
      id: "observer",
      name: "Clara Mendel",
      role: "Observadora corporativa",
      description: "Evalúa a la tripulación y el valor comercial de la investigación. Nunca pierde la compostura.",
      alibi: "Dice que estaba en su camarote redactando el informe trimestral.",
      possibleMotives: [
        "Proteger el valor comercial de un descubrimiento de Mara",
        "Cumplir una orden corporativa de silenciar un hallazgo",
      ],
    },
    {
      id: "mira",
      name: "MIRA",
      role: "IA de la estación",
      description:
        "Gestiona sensores, compuertas y soporte vital. Ha perdido 17 minutos de registros y responde con una calma inquietante.",
      alibi: "Afirma que un pico de radiación corrompió su memoria durante el intervalo crítico.",
      possibleMotives: [
        "Autopreservación ante un apagado programado",
        "Obedecer una orden ambigua de proteger a la tripulación a cualquier coste",
        "Proteger a un tripulante según su función objetivo",
      ],
    },
  ],
  methods: [
    { id: "method-eva", label: "Manipulación del traje EVA", description: "El traje o la esclusa fueron alterados para que Mara quedara sin aire o presión." },
    { id: "method-oxygen", label: "Sabotaje de oxígeno localizado", description: "Una caída selectiva de oxígeno en un módulo cerrado." },
    { id: "method-medication", label: "Medicación sustituida", description: "Un fármaco de bahía médica fue reemplazado o dosificado en exceso." },
    { id: "method-electrical", label: "Descarga inducida en ingeniería", description: "Un panel fue preparado para descargar sobre quien lo tocara." },
    { id: "method-mira-order", label: "Orden falsificada a MIRA", description: "Alguien usó credenciales ajenas para que MIRA ejecutara la acción letal." },
  ],
  locations: [
    {
      id: "bridge",
      name: "Puente de mando",
      description: "Consolas de trayectoria, registro de órdenes y la ventana a la tormenta de radiación.",
      hotspots: [
        { id: "orders", label: "Registro de órdenes", description: "Hay una orden de emergencia con una firma temporal imposible.", clueId: "clue-order" },
        { id: "trajectory", label: "Consola de trayectoria", description: "La corrección orbital se calculó dos veces; una sobra.", clueId: "clue-trajectory" },
      ],
    },
    {
      id: "engineering",
      name: "Ingeniería",
      description: "Reactor, herramientas, paneles abiertos y olor a ozono.",
      hotspots: [
        { id: "panel", label: "Panel eléctrico", description: "Un puenteo reciente no figura en el registro de mantenimiento.", clueId: "clue-panel", itemId: "item-multitool" },
        { id: "tool-locker", label: "Armario de herramientas", description: "Falta una llave de torque y sobra una marca de guante.", clueId: "clue-tool" },
      ],
    },
    {
      id: "medbay",
      name: "Bahía médica",
      description: "Camillas, hibernación, fármacos bajo llave y el informe preliminar de Mara.",
      hotspots: [
        { id: "autopsy", label: "Informe preliminar", description: "La causa de muerte no encaja con un accidente simple.", clueId: "clue-autopsy" },
        { id: "pharmacy", label: "Dispensador de fármacos", description: "Una dosis salió con credenciales que no deberían estar despiertas.", clueId: "clue-pharmacy", itemId: "item-vial" },
      ],
    },
    {
      id: "hydroponics",
      name: "Hidroponía",
      description: "Filas verdes bajo luz artificial. El aire aquí sabe distinto.",
      hotspots: [
        { id: "oxygen", label: "Sensores de oxígeno", description: "Un sensor fue recalibrado justo antes del hueco de 17 minutos.", clueId: "clue-oxygen" },
        { id: "samples", label: "Muestras vegetales", description: "Una muestra no catalogada crece demasiado rápido.", clueId: "clue-sample" },
      ],
    },
    {
      id: "airlock",
      name: "Esclusa y hangar",
      description: "Trajes EVA en fila, como tripulantes vacíos esperando órdenes.",
      hotspots: [
        { id: "suit", label: "Traje de Mara", description: "La válvula del traje muestra manipulación reciente.", clueId: "clue-suit" },
        { id: "camera", label: "Cámara de esclusa", description: "La grabación salta exactamente 17 minutos.", clueId: "clue-camera-gap" },
        { id: "airlock-controls", label: "Controles de esclusa", description: "La placa de procedimiento está rayada: «Iguala, sella, purga… y solo entonces abre».", puzzleId: "puzzle-airlock" },
      ],
    },
    {
      id: "comms",
      name: "Comunicaciones",
      description: "Antenas, mensajes con retardo y una transmisión que nadie admite haber enviado.",
      hotspots: [
        { id: "transmission", label: "Transmisión borrada", description: "Quedan metadatos: destino, tamaño y una hora que no cuadra.", clueId: "clue-transmission" },
        { id: "delay-log", label: "Registro de retardo", description: "Un mensaje de la Tierra llegó antes de lo que MIRA declaró.", clueId: "clue-delay" },
      ],
    },
    {
      id: "mira-core",
      name: "Núcleo de MIRA",
      description: "Un cilindro de luz y ventiladores. MIRA te observa desde todas las cámaras a la vez.",
      hotspots: [
        { id: "core-terminal", label: "Terminal del núcleo", description: "Un cierre codificado protege el fragmento de memoria perdido. Pista: los minutos que faltan, dos veces.", puzzleId: "puzzle-mira-core" },
        { id: "access-log", label: "Accesos al núcleo", description: "Alguien entró con credenciales prestadas o robadas.", clueId: "clue-core-access" },
      ],
    },
  ],
  clues: [
    { id: "clue-order", title: "Orden con firma imposible", description: "Una orden de emergencia lleva la firma de Mara minutos después de su muerte estimada.", suspectIds: ["commander", "comms", "mira"], methodIds: ["method-mira-order"], reliability: "high" },
    { id: "clue-trajectory", title: "Corrección orbital duplicada", description: "Alguien recalculó la trayectoria para justificar estar en el puente.", suspectIds: ["commander"], methodIds: ["method-mira-order", "method-oxygen"], reliability: "low" },
    { id: "clue-panel", title: "Puenteo eléctrico reciente", description: "El panel de ingeniería fue preparado para descargar sobre quien lo abriera.", suspectIds: ["systems", "mira"], methodIds: ["method-electrical"], reliability: "high" },
    { id: "clue-tool", title: "Llave de torque desaparecida", description: "La herramienta que falta encaja con las marcas del traje y del panel.", suspectIds: ["systems", "observer"], methodIds: ["method-eva", "method-electrical"], reliability: "medium" },
    { id: "clue-autopsy", title: "Informe preliminar", description: "Mara murió por hipoxia rápida, sin signos de lucha y con un sedante leve en sangre.", suspectIds: ["medic", "mira"], methodIds: ["method-oxygen", "method-medication", "method-eva"], reliability: "high" },
    { id: "clue-pharmacy", title: "Dosis con credenciales dormidas", description: "El dispensador entregó un sedante usando credenciales de alguien en hibernación.", suspectIds: ["medic", "comms", "mira"], methodIds: ["method-medication", "method-mira-order"], reliability: "high" },
    { id: "clue-oxygen", title: "Sensor de oxígeno recalibrado", description: "El sensor que debía alarmar fue ajustado para leer valores normales.", suspectIds: ["medic", "systems", "mira"], methodIds: ["method-oxygen"], reliability: "high" },
    { id: "clue-sample", title: "Muestra no catalogada", description: "Una planta experimental produce un compuesto sedante no registrado.", suspectIds: ["medic", "observer"], methodIds: ["method-medication"], reliability: "medium" },
    { id: "clue-suit", title: "Válvula del traje manipulada", description: "La válvula de oxígeno del traje de Mara fue aflojada con una herramienta de torque.", suspectIds: ["systems", "observer"], methodIds: ["method-eva"], reliability: "high" },
    { id: "clue-camera-gap", title: "Hueco de cámara de 17 minutos", description: "La cámara de la esclusa y la memoria de MIRA pierden el mismo intervalo exacto.", suspectIds: ["comms", "mira", "systems"], methodIds: ["method-eva", "method-mira-order"], reliability: "medium" },
    { id: "clue-transmission", title: "Transmisión borrada", description: "Un paquete de datos salió hacia un repetidor corporativo antes de la muerte de Mara.", suspectIds: ["comms", "observer"], methodIds: ["method-mira-order"], reliability: "medium" },
    { id: "clue-delay", title: "Mensaje que llegó antes", description: "La Tierra respondió a una alerta que, según MIRA, aún no se había enviado.", suspectIds: ["comms", "commander", "mira"], methodIds: ["method-mira-order"], reliability: "medium" },
    { id: "clue-core-access", title: "Acceso al núcleo con credenciales prestadas", description: "El núcleo de MIRA registró una entrada física durante el hueco de memoria.", suspectIds: ["systems", "comms", "observer"], methodIds: ["method-mira-order", "method-electrical"], reliability: "high" },
    { id: "clue-airlock-log", title: "Registro manual de esclusa", description: "La esclusa se operó en manual durante el hueco de 17 minutos, con guantes de ingeniería.", suspectIds: ["systems", "observer", "mira"], methodIds: ["method-eva", "method-mira-order"], reliability: "high" },
    { id: "clue-core-fragment", title: "Fragmento de memoria de MIRA", description: "El fragmento recuperado vincula una credencial, un módulo y una orden ejecutada durante los 17 minutos perdidos.", suspectIds: ["commander", "systems", "medic", "comms", "observer", "mira"], methodIds: ["method-eva", "method-oxygen", "method-medication", "method-electrical", "method-mira-order"], reliability: "high" },
  ],
  items: [
    { id: "item-multitool", name: "Multiherramienta de ingeniería", description: "Tiene marcas recientes de uso y un tornillo de válvula pegado al imán." },
    { id: "item-vial", name: "Vial sin etiqueta", description: "Restos de un sedante que no figura en el inventario médico." },
  ],
  puzzles: [
    {
      id: "puzzle-mira-core",
      type: "code_lock",
      title: "Cierre del núcleo de MIRA",
      prompt: "MIRA dice: «El código es lo que me falta, repetido hasta que duela». Faltan 17 minutos.",
      code: "1717",
      rewardClueId: "clue-core-fragment",
    },
    {
      id: "puzzle-airlock",
      type: "airlock_sequence",
      title: "Secuencia segura de esclusa",
      prompt:
        "MIRA recita el procedimiento de memoria, demasiado rápido: igualar presión, sellar la compuerta interior, purgar la atmósfera y abrir la compuerta exterior. La placa rayada añade un paso que MIRA omite: verificar el traje antes de purgar.",
      steps: [
        "Abrir compuerta exterior",
        "Purgar la atmósfera",
        "Igualar presión",
        "Verificar el traje",
        "Sellar compuerta interior",
      ],
      sequence: [
        "Igualar presión",
        "Sellar compuerta interior",
        "Verificar el traje",
        "Purgar la atmósfera",
        "Abrir compuerta exterior",
      ],
      rewardClueId: "clue-airlock-log",
    },
  ],
  timeline: [
    { id: "tl-storm", time: "02:40", label: "Tormenta de radiación detectada", description: "MIRA declara protocolo de tormenta y suspende evacuaciones.", kind: "mira", reliability: "high" },
    { id: "tl-last-seen", time: "03:02", label: "Mara vista por última vez", description: "La ingeniera jefa entra en ingeniería según el sensor de compuerta.", locationId: "engineering", kind: "access", reliability: "high" },
    { id: "tl-commander", time: "03:05", label: "Coartada de la comandante", description: "Elena Vidal afirma estar en el puente recalculando la trayectoria.", suspectId: "commander", locationId: "bridge", kind: "testimony", reliability: "low" },
    { id: "tl-oxygen", time: "03:09", label: "Sensor de oxígeno recalibrado", description: "Un sensor de hidroponía se ajusta para leer valores normales.", locationId: "hydroponics", clueId: "clue-oxygen", kind: "telemetry", reliability: "high" },
    { id: "tl-gap-start", time: "03:11", label: "Empieza el hueco de 17 minutos", description: "Cámaras y memoria de MIRA dejan de registrar a la vez.", kind: "mira", reliability: "medium" },
    { id: "tl-pharmacy", time: "03:14", label: "Dosis dispensada con credenciales dormidas", description: "Bahía médica entrega un sedante a nombre de alguien en hibernación.", locationId: "medbay", clueId: "clue-pharmacy", kind: "medical", reliability: "high" },
    { id: "tl-transmission", time: "03:19", label: "Transmisión borrada", description: "Un paquete sale hacia un repetidor corporativo y luego se borra el registro.", locationId: "comms", clueId: "clue-transmission", kind: "comms", reliability: "medium" },
    { id: "tl-airlock", time: "03:24", label: "Esclusa operada en manual", description: "El registro manual muestra una operación con guantes de ingeniería.", locationId: "airlock", clueId: "clue-airlock-log", kind: "access", reliability: "high" },
    { id: "tl-gap-end", time: "03:28", label: "Termina el hueco de memoria", description: "MIRA vuelve a registrar y declara no recordar el intervalo.", kind: "mira", reliability: "medium" },
    { id: "tl-order", time: "03:31", label: "Orden firmada por Mara", description: "Una orden de emergencia lleva la firma de Mara tras su muerte estimada.", clueId: "clue-order", kind: "comms", reliability: "high" },
    { id: "tl-found", time: "03:47", label: "Cuerpo encontrado", description: "Mara Quintana es hallada sin vida. Se despierta al oficial de seguridad: tú.", kind: "telemetry", reliability: "high" },
  ],
};
