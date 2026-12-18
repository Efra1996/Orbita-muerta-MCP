import type { CaseSpec } from "./schemas.js";

/**
 * Neutral, theme-free fixture. It exists only so the technical MVP can be
 * played/tested before a real theme is defined. In production the connected
 * agent supplies its own CaseSpec to start_investigation.
 */
export const demoCase: CaseSpec = {
  title: "Caso de prueba técnico",
  premise:
    "Un objeto protegido ha desaparecido de una sala cerrada. Tres personas tenían acceso. Inspecciona lugares, reúne evidencias, resuelve el cierre codificado y formula una acusación con pruebas.",
  objective: "Identifica a la persona responsable, su móvil y el método usado.",
  suspects: [
    {
      id: "suspect-a",
      name: "Persona A",
      role: "Administración",
      description: "Conoce los horarios y los accesos.",
      alibi: "Dice que estuvo revisando registros durante todo el intervalo.",
      possibleMotives: ["Ocultar un error administrativo", "Obtener un beneficio económico"],
    },
    {
      id: "suspect-b",
      name: "Persona B",
      role: "Mantenimiento",
      description: "Conoce cerraduras, cámaras y puntos ciegos.",
      alibi: "Dice que estaba reparando un equipo en otra planta.",
      possibleMotives: ["Vengarse de una sanción", "Vender el objeto sustraído"],
    },
    {
      id: "suspect-c",
      name: "Persona C",
      role: "Visita autorizada",
      description: "Tenía una autorización temporal y conocía el valor del objeto.",
      alibi: "Dice que salió antes de que se cerrara la sala.",
      possibleMotives: ["Cumplir un encargo externo", "Proteger su reputación"],
    },
  ],
  methods: [
    { id: "method-key", label: "Llave duplicada", description: "Entrada sin forzar la cerradura." },
    { id: "method-window", label: "Acceso lateral", description: "Entrada por una abertura secundaria." },
    { id: "method-insider", label: "Ayuda interna", description: "Alguien desactivó temporalmente la seguridad." },
  ],
  locations: [
    {
      id: "room-1",
      name: "Sala principal",
      description: "Espacio neutro de pruebas con varios puntos inspeccionables.",
      hotspots: [
        {
          id: "desk",
          label: "Mesa de trabajo",
          description: "Hay marcas recientes y un registro incompleto.",
          clueId: "clue-register",
          itemId: "item-glove",
        },
        {
          id: "door",
          label: "Puerta",
          description: "La cerradura no muestra daños evidentes.",
          clueId: "clue-door",
        },
        {
          id: "cabinet",
          label: "Armario codificado",
          description: "Un cierre numérico protege un compartimento.",
          puzzleId: "puzzle-code",
        },
      ],
    },
    {
      id: "room-2",
      name: "Zona de acceso",
      description: "Punto de entrada y salida del recinto.",
      hotspots: [
        {
          id: "camera",
          label: "Registro de cámara",
          description: "Faltan unos minutos de grabación.",
          clueId: "clue-camera",
        },
        {
          id: "window",
          label: "Abertura lateral",
          description: "Hay polvo alterado, pero también marcas antiguas.",
          clueId: "clue-window",
        },
      ],
    },
  ],
  clues: [
    {
      id: "clue-register",
      title: "Registro alterado",
      description: "Una línea del registro fue reescrita con tinta distinta.",
      suspectIds: ["suspect-a"],
      methodIds: ["method-insider"],
      reliability: "high",
    },
    {
      id: "clue-door",
      title: "Cerradura intacta",
      description: "No hay forzamiento; quien entró tenía una llave o ayuda.",
      suspectIds: ["suspect-a", "suspect-b"],
      methodIds: ["method-key", "method-insider"],
      reliability: "high",
    },
    {
      id: "clue-camera",
      title: "Hueco de grabación",
      description: "La cámara se detuvo justo durante el intervalo crítico.",
      suspectIds: ["suspect-b"],
      methodIds: ["method-insider"],
      reliability: "medium",
    },
    {
      id: "clue-window",
      title: "Polvo alterado",
      description: "La abertura lateral pudo usarse, aunque las marcas no son concluyentes.",
      suspectIds: ["suspect-c"],
      methodIds: ["method-window"],
      reliability: "low",
    },
    {
      id: "clue-ledger",
      title: "Anotación oculta",
      description: "El compartimento guardaba una anotación que vincula un móvil con el acceso usado.",
      suspectIds: ["suspect-a", "suspect-b", "suspect-c"],
      methodIds: ["method-key", "method-window", "method-insider"],
      reliability: "high",
    },
  ],
  items: [
    { id: "item-glove", name: "Guante de trabajo", description: "Un guante limpio, quizá usado para no dejar huellas." },
  ],
  puzzles: [
    {
      id: "puzzle-code",
      type: "code_lock",
      title: "Cierre codificado",
      prompt: "Código de demostración: prueba 2468. En un caso real, la pista debe deducirse de la narrativa.",
      code: "2468",
      rewardClueId: "clue-ledger",
    },
  ],
  timeline: [],
};
