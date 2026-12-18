# Qué hace adictivas a las aplicaciones y qué aplicar en Órbita muerta

Estudio breve (2026-12-18). Objetivo: enganche legítimo, no dependencia. Se descartan patrones oscuros
(loot boxes de pago, FOMO con caducidad artificial, rachas que castigan, scroll infinito).

## Mecanismos con evidencia

1. **Recompensa variable** (Skinner, refuerzo de razón variable): las recompensas impredecibles
   enganchan más que las previsibles; es el mecanismo de tragaperras, pull-to-refresh y TikTok.
   La dopamina responde a la anticipación, no solo al premio.
2. **Ciclos cortos de recompensa**: TikTok entrega un ciclo completo en segundos; decenas de
   micro-recompensas por sesión.
3. **Sin puntos de parada**: scroll infinito y autoplay eliminan el momento de decidir parar.
4. **Personalización algorítmica**: el contenido se adapta a cada usuario y activa más el circuito
   de recompensa que el genérico.
5. **Efecto Zeigarnik**: las tareas inacabadas se recuerdan y tiran más que las completadas;
   barras casi llenas y misiones abiertas.
6. **Efecto gradiente de meta**: aceleramos al acercarnos a la meta; una barra al 90% tira más
   que una al 10%. El progreso "regalado" inicial ayuda a arrancar.
7. **Aversión a la pérdida / rachas**: perder duele más que ganar; rachas diarias y recompensas
   que caducan fuerzan el regreso (Duolingo).
8. **Casi-acierto (near miss)**: quedarse a un paso del premio motiva otro intento.
9. **Inversión del usuario** (modelo Hook de Eyal): lo que el usuario construye dentro del
   producto (notas, colecciones, conexiones) hace más costoso abandonarlo.
10. **Flujo y autonomía** (Csikszentmihalyi; teoría de la autodeterminación): reto ajustado a la
    habilidad, competencia y autonomía predicen disfrute duradero mejor que el botín.

## Aplicación a Órbita muerta

### Aplicar (enganche sano)
- **Micro-recompensas frecuentes**: cada hotspot inspeccionado da algo (pista, objeto, evento de
  cronología, frase de MIRA). Nunca un clic vacío. Ciclo: explorar → descubrir → anticipar.
- **Recompensa variable honesta**: no sabes qué hotspot esconde la pista clave ni qué dirá un
  sospechoso al interrogarlo; la incertidumbre viene del caso, no de un azar amañado.
- **Zeigarnik visible**: dashboard con pistas 3/14, cronología con eventos retenidos (+4),
  puzles sin resolver. Lo inacabado tira.
- **Gradiente de meta**: barra de progreso del caso; al superar el umbral de acusación, el
  dashboard lo celebra y sugiere acusar.
- **Casi-acierto informativo**: acusación fallida con feedback agregado ("2 de 3 elementos
  correctos" sin decir cuáles) invita a reintentar con cabeza. (Requiere decidir si se revela
  el conteo; hoy el feedback es agregado sin conteo.)
- **Inversión**: notas, conexiones entre pistas y tablero de evidencias del jugador; su teoría
  construida es suya (efecto IKEA).
- **Personalización por la IA**: el agente adapta narración, dificultad de interrogatorios y
  pistas a cómo juega cada persona; casos generados nuevos cada partida.
- **Caso diario / racha suave**: un caso corto diario generado, con racha que suma pero no
  castiga (sin perder nada al fallar un día). Retención sin chantaje.
- **Final con gancho**: epílogo según evidencias + "nuevo caso" inmediato; cerrar un caso abre
  la anticipación del siguiente.

### No aplicar
- Scroll infinito: acabamos de eliminarlo con el dashboard, y con razón.
- Loot boxes o azar de pago, escasez artificial, cuentas atrás de FOMO.
- Rachas punitivas o notificaciones de culpa.
- Recompensas que sustituyan al juego: si el botín importa más que deducir, el diseño ha fallado.

## Prioridad de implementación
1. Micro-recompensa en cada inspección + celebración en dashboard al cruzar umbrales.
2. Feedback de casi-acierto en acusaciones.
3. Caso diario generado con racha suave.
4. Personalización de dificultad e interrogatorios por el agente.

## Fuentes consultadas
- Rewire Labs, "Why Is My Phone So Addictive?" (2026): refuerzo variable, dopamina anticipatoria.
- Dr. Jud Brewer, "TikTok Addiction" (2025): contenido variable, autoplay, personalización, ciclos cortos; estudio Baylor 2025.
- Artec Research, "Designed Dependency" (2024): recompensa variable, scroll infinito, eliminación de puntos de parada.
- Revisiones de psicología de juegos: Zeigarnik, gradiente de meta, aversión a la pérdida, near miss, flujo.
- Modelo Hook (Eyal, 2014) y bucles de hábito (Duhigg; Fogg B=MAP).
