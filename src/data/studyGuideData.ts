export interface ConceptMapRow {
  conceptoLibro: string;
  implementacionRfCopilot: string;
  porQueImporta: string;
}

export interface StudyModule {
  numero: number;
  titulo: string;
  ejeTeorico: string;
  resumen: string;
  conceptosClave: Array<{ termino: string; explicacion: string }>;
  ejemploEnTuApp: string;
  trampaComun: string;
}

export interface QuizItem {
  pregunta: string;
  respuestaModelo: string;
}

export const STUDY_CONCEPT_MAP: ConceptMapRow[] = [
  {
    conceptoLibro: 'Evaluación de Sistemas IA (Eval-Driven Development)',
    implementacionRfCopilot:
      'Suite automatizada npm run test:gandalf con las 4 Pruebas (503, Skills, HITL/422, 429->200 + Anti-Leak)',
    porQueImporta:
      'Un sistema con LLM no se valida solo "viéndolo responder"; exige aserciones determinísticas de seguridad, formato y resiliencia.',
  },
  {
    conceptoLibro: 'Adaptation Ladder (Prompt -> RAG -> Tools -> Fine-Tuning)',
    implementacionRfCopilot:
      'AGENT_BOOTSTRAP.md + SKILL.md -> pgvector Datasheets -> FastMCP Pydantic Tools -> QLoRA + DPO',
    porQueImporta:
      'Resuelve primero con contexto y herramientas tipadas antes de entrenar pesos, reservando QLoRA/DPO para formato y latencia edge.',
  },
  {
    conceptoLibro: 'Agentic Workflows, Tool Use & Structured Outputs',
    implementacionRfCopilot:
      'Co-Work Real ("Zero Blind Buttons"), esquemas cowork_contracts.json y JSON Patch RFC 6902',
    porQueImporta:
      'Elimina botones ciegos y evita que el modelo invente aritmética binaria (latches 24-bit ADF4360-1).',
  },
  {
    conceptoLibro: 'Context Engineering & Memory Architecture',
    implementacionRfCopilot:
      'Carga progresiva (~400 tok vs ~4.850 tok) + Working Memory + RAG HNSW + DWH / audit_trace.jsonl SHA-256',
    porQueImporta:
      'Evita el colapso de atención ("lost in the middle"), baja costos/latencia >90% y conserva trazabilidad inmutable.',
  },
  {
    conceptoLibro: 'Guardrails, Routing, Cost Engineering & Observability',
    implementacionRfCopilot:
      'k_max=3, detector SHA-256, presupuesto 25k tok, freno HITL interrupt(), HTTP 422 y fallback Ollama->Groq->OpenRouter->HF',
    porQueImporta:
      'Acota el peor escenario en tiempo/dinero, impide bucles infinitos y bloquea escrituras físicas peligrosas en hardware RF.',
  },
  {
    conceptoLibro: 'Finetuning (QLoRA / DPO) & Quantized Edge Inference',
    implementacionRfCopilot:
      'Qwen2.5-3B 4-bit + DPO constitucional + poda física BPE/embeddings + GGUF Q4_K_M en Ollama CPU ($0 USD)',
    porQueImporta:
      'Permite correr IA agéntica privada dentro del laboratorio CITEDEF sin GPU dedicada y sin costos por token.',
  },
];

export const STUDY_MODULES: StudyModule[] = [
  {
    numero: 1,
    titulo: 'Fundamentos, Naturaleza Probabilística y Cuándo Usar Agentes',
    ejeTeorico: 'Capítulos 1–2 de AI Engineering (Foundation Models & Adaptation)',
    resumen:
      'Los modelos de lenguaje predicen el siguiente token de forma probabilística, no ejecutan álgebra exacta ni lógica booleana rígida como un compilador. En RF-CoPilot, el problema físico del demostrador (ADF4360-1 + AD9761 + AD8349 + Nexys 2) combina lenguaje natural ambiguo de un operador con ecuaciones estrictas. Por eso no alcanza ni un script if/else rígido ni un chat monolítico: se necesita un agente que entienda intención y delegue toda aritmética a código determinístico.',
    conceptosClave: [
      {
        termino: 'Spec-Driven Engineering (Diseño Guiado por Especificación)',
        explicacion:
          'Antes de escribir código, se formalizan contratos de entrada/salida, límites físicos, presupuestos de tokens y pruebas de aceptación. El código obedece al contrato, no al revés.',
      },
      {
        termino: 'Temperatura y Sampling en Sistemas Productivos',
        explicacion:
          'Para enrutamiento JSON y selección de herramientas se usa temperatura baja (0.1–0.2) con formato estructurado, reduciendo variabilidad estocástica sin perder comprensión semántica.',
      },
      {
        termino: 'Delegación Matemática Determinística',
        explicacion:
          'Regla de oro de la arquitectura: el LLM nunca calcula latches de 24 bits ni divisiones de reloj mentalmente; extrae parámetros y llama a herramientas tipadas verificables.',
      },
    ],
    ejemploEnTuApp:
      'Para 2450.0 MHz con f_REF=10 MHz y P=16/17, un chat libre llegó a alucinar 0x026402 (2448 MHz). La tool calc_and_stage_adf4360_spi calcula de forma exacta N=9800, B=612, A=8 y N_Latch=0x026422.',
    trampaComun:
      'Pedirle al LLM que devuelva directamente registros hexadecimales o voltajes calculados en texto libre sin pasar por funciones validadas.',
  },
  {
    numero: 2,
    titulo: 'Co-Work Real ("Zero Blind Buttons"), Protocolo MCP y JSON Patch',
    ejeTeorico: 'Tool Calling, Model Context Protocol & Structured Interfaces',
    resumen:
      'El anti-patrón más frecuente al integrar IA en una app existente es dejar todos los botones CRUD mutando la base de datos por detrás y pegar un chatbot decorativo al costado. Co-Work Real invierte esa relación: la interfaz solo captura contexto ({selected_ids, current_view, human_intent, constraints}) y ninguna mutación puede ocurrir si el servidor MCP está apagado.',
    conceptosClave: [
      {
        termino: 'MCP Resources vs MCP Tools',
        explicacion:
          'Los Resources (rf://hardware/*) son vistas de solo lectura seguras para inspeccionar estado vivo; las Tools (@mcp.tool con Pydantic) concentran toda lógica que propone cambios de estado.',
      },
      {
        termino: 'Contrato JSON (Por qué JSON y JSON Schema)',
        explicacion:
          'JSON (JavaScript Object Notation) es texto liviano, legible por humanos y parseable de forma estricta por máquinas. Un contrato JSON fija qué claves y tipos son obligatorios entre UI, LLM y servidor.',
      },
      {
        termino: 'JSON Patch (RFC 6902)',
        explicacion:
          'En lugar de reemplazar todo el objeto de hardware, describe únicamente operaciones mínimas ({op:"replace", path:"/f_lo_mhz", value:2450}), haciendo auditable exactamente qué cambia.',
      },
    ],
    ejemploEnTuApp:
      'Si MCP_ENABLED pasa a false (Prueba 1), POST /cowork/intent y /cowork/approve bloquean toda escritura con HTTP 503 MCP_SERVER_OFFLINE y 0 campos alterados en rf://hardware/*.',
    trampaComun:
      'Dejar un endpoint REST directo "para probar más rápido" que actualice registros cuando el agente o MCP no responden.',
  },
  {
    numero: 3,
    titulo: 'Ingeniería de Contexto, Skills Progresivas y Memoria Híbrida',
    ejeTeorico: 'Capítulo 6 de AI Engineering (RAG, Context Window & Memory)',
    resumen:
      'La ventana de contexto es finita, cara y propensa a degradarse cuando se la satura con texto irrelevante. En lugar de inyectar todos los datasheets de Analog Devices en un prompt gigante (~4.850 tokens), RF-CoPilot carga una constitución mínima (AGENT_BOOTSTRAP.md ~280 tok) e inyecta bajo demanda solo la SKILL.md que coincide con los componentes seleccionados.',
    conceptosClave: [
      {
        termino: 'Carga Progresiva de Skills (Progressive Disclosure)',
        explicacion:
          'Cada SKILL.md declara metadatos (target_components, allowed_mcp_tools, requires_hitl) y reglas focalizadas (~350-430 tok), reduciendo el consumo de tokens más de un 90% por turno.',
      },
      {
        termino: 'Memoria Tripartita (Working / RAG / DWH)',
        explicacion:
          '1) Working Memory: estado compacto de sesión sin CSV crudos; 2) RAG (pgvector HNSW 768 dims): búsqueda semántica de datasheets e incidentes; 3) DWH / audit_trace.jsonl: log inmutable append-only.',
      },
      {
        termino: 'Compactación de Estado entre Ciclos',
        explicacion:
          'En ciclos Supervisor -> Worker -> Critic, no se reenvía todo el chat histórico; solo viaja el JSON estructurado de salida y las violaciones puntuales.',
      },
    ],
    ejemploEnTuApp:
      'Seleccionar ["ad9761","ad8349"] en la consola carga únicamente skills/iq-constellation-diag/SKILL.md y deja sin cargar spi-pll-config ni vhdl-timing-verify.',
    trampaComun:
      'Concatenar trazas crudas de osciloscopio o manuales PDF enteros en cada llamada al modelo, disparando latencia, costo y alucinaciones.',
  },
  {
    numero: 4,
    titulo: 'Orquestación Multiagente, Control de Costos y Fallback Multi-Proveedor',
    ejeTeorico: 'Routing, State Machines, Token Budgets & Inference Resilience',
    resumen:
      'Todo grafo agéntico necesita cotas matemáticas para no quedar atrapado en reintentos costosos ni depender de la disponibilidad de una única API cloud. En RF-CoPilot, tanto los ciclos de reintento como los proveedores de inferencia están acotados y ordenados por prioridad y costo.',
    conceptosClave: [
      {
        termino: 'Worst-Case Token Cost y Hard Stops',
        explicacion:
          'C_worst = T_router + k_max*(T_worker+T_tool+T_critic) + T_synth = 21.940 tok (bajo un Hard Cap de 25.000 tok). Además k_max=3 y sha256(tool+args) cortan bucles repetitivos.',
      },
      {
        termino: 'Model Tiering (Capas de Modelos)',
        explicacion:
          'Tier 1 (SLM 3B-8B local o instant) enruta en <220 ms; Tier 2 invoca tools estructuradas; Tier 3 / Critic o reglas determinísticas arbitran restricciones físicas.',
      },
      {
        termino: 'Cadena Unificada OpenAI SDK + Fallback',
        explicacion:
          'Usando la interfaz estándar OpenAI(base_url, api_key) gobernada por .env, si Ollama local está apagado (503) o Groq devuelve HTTP 429, el router conmuta automáticamente a OpenRouter y Hugging Face.',
      },
    ],
    ejemploEnTuApp:
      'En server.ts y multi_provider_router.py, cada intento fallido queda registrado en fallback_attempts y se muestra en vivo dentro de la tarjeta HITL sin romper el flujo del operador.',
    trampaComun:
      'Usar un bucle while True sin límite de iteraciones ni detección de argumentos repetidos entre Worker y Critic.',
  },
  {
    numero: 5,
    titulo: 'Guardrails Físicos, Freno HITL (interrupt) y Trazabilidad SHA-256',
    ejeTeorico: 'Safety, Human-in-the-Loop & Auditability in Critical Systems',
    resumen:
      'En sistemas reales de laboratorio o industria, la autonomía del agente debe detenerse antes de producir efectos irreversibles sobre el mundo físico. La seguridad se construye por capas: validación de esquema/física antes del plan, interrupción humana obligatoria con diferencia exacta y registro criptográfico append-only.',
    conceptosClave: [
      {
        termino: 'Guardrails Determinísticos (HTTP 422)',
        explicacion:
          'Si un pedido solicita f_PFD > 8 MHz, A >= B, excitación LO > -10 dBm, offset DAC fuera de [-64, +64] o margen VHDL < 5 ns, el servidor rechaza con HTTP 422 antes de siquiera proponer un cambio.',
      },
      {
        termino: 'Freno HITL Bifásico (interrupt -> approve/reject)',
        explicacion:
          'La Fase 1 devuelve HITL_DIFF_CARD con tabla Antes vs Después y JSON Patch sin mutar rf://hardware/*. Solo tras POST /cowork/approve explícito se ejecuta la mutación.',
      },
      {
        termino: 'Trazabilidad en Dos Etapas con SHA-256',
        explicacion:
          'audit_trace.jsonl registra HITL_PROPOSAL_CREATED y luego MCP_TOOL_COMMITTED (o CANCELLED_BY_HUMAN) junto con operator_id y el hash SHA-256 del estado resultante.',
      },
    ],
    ejemploEnTuApp:
      'Al solicitar f_pfd=10 MHz (Prueba 3B), la app bloquea el flujo con SAFETY_GUARD_BLOCKED; al aprobar un cambio válido (Prueba 3A), el hash SHA-256 queda sellado en audit_trace.jsonl.',
    trampaComun:
      'Mostrar un modal genérico de "¿Está seguro?" sin exhibir los valores numéricos exactos ni el diff campo por campo antes de escribir.',
  },
  {
    numero: 6,
    titulo: 'Evaluación Integral y Auditoría Automatizada (Filtro Gandalf)',
    ejeTeorico: 'Capítulos 3–4 de AI Engineering (Evaluation Methodology)',
    resumen:
      'Chip Huyen insiste en que la evaluación define la madurez de un sistema de IA: primero se define qué fallas son inaceptables (pruebas eliminatorias) y se automatiza la verificación punta a punta. En RF-CoPilot, ese criterio se traduce en 4 pruebas reproducibles mediante un comando único.',
    conceptosClave: [
      {
        termino: 'Pruebas Eliminatorias vs Desempeño',
        explicacion:
          'Prueba 1 (bloqueo 503 sin MCP) y Prueba 3 (freno HITL sin mutación prematura + 422 físico) son binarias y eliminatorias: si fallan, la arquitectura no es segura aunque el texto sea fluido.',
      },
      {
        termino: 'Simulación Controlada de Fallas Cloud (HTTP 429)',
        explicacion:
          'Un gateway HTTP local efímero permite probar de forma determinística en CI/CD que un rate-limit 429 en Groq dispara realmente el fallback a OpenRouter 200 en cada corrida.',
      },
      {
        termino: 'Higiene Anti-Leak (.gitignore / .env.example)',
        explicacion:
          'La evaluación verifica automáticamente que el archivo .env real jamás entre en el repositorio ni en el paquete .zip exportable.',
      },
    ],
    ejemploEnTuApp:
      'Ejecutando npm run test:gandalf se levanta un servidor aislado con traza temporal y gateway simulado 503->429->200, validando las 4 Pruebas (100/100) en segundos.',
    trampaComun:
      'Evaluar un agente mirando solamente un ejemplo feliz manual sin testear desconexiones de herramientas, límites físicos ni fugas de secretos.',
  },
  {
    numero: 7,
    titulo: 'Fine-Tuning (QLoRA + DPO), Poda BPE y Despliegue Edge CPU a $0',
    ejeTeorico: 'Capítulos 7–9 de AI Engineering + LLM Engineer’s Handbook',
    resumen:
      'Cuando se busca latencia local, privacidad de laboratorio y costo cero por token en hardware modesto sin GPU (CPU + RAM acotada), se entrena en GPU gratuita (T4 Colab) usando QLoRA + DPO, se recortan tokens de idiomas no utilizados del vocabulario y se cuantiza el resultado a GGUF Q4_K_M para Ollama.',
    conceptosClave: [
      {
        termino: 'QLoRA 4-bit (NF4) + Adaptadores Modulares',
        explicacion:
          'Congela el modelo base W0 cuantizado a 4 bits y entrena matrices LoRA de rango bajo (r=16, ~30–50 MB) para especializar Router, Worker RF y Critic sin multiplicar la RAM.',
      },
      {
        termino: 'DPO (Direct Preference Optimization)',
        explicacion:
          'Alinea al modelo con pares (Elegida vs Rechazada) para preferir siempre invocar herramientas tipadas y rechazar f_PFD > 8 MHz en lugar de inventar números.',
      },
      {
        termino: 'Poda Física BPE (Byte-Level) y GGUF Q4_K_M',
        explicacion:
          'Recorta físicamente embed_tokens y lm_head (actualizando config.vocab_size y tie_word_embeddings) y reindexa vocab + merges (string o list) en tokenizer.json decodificando con tok.decode([idx]) para conservar tildes en español.',
      },
    ],
    ejemploEnTuApp:
      'La Sección 7 exporta el script completo listo para Colab que fusiona FP16, poda tokens CJK/árabes/cirílicos conservando español/código, convierte a GGUF Q4_K_M y genera el Modelfile con las 4 reglas físicas y num_gpu 0.',
    trampaComun:
      'Filtrar vocabulario de Qwen2.5 solo por string del token en tokenizer.json sin usar tok.decode([idx]), lo que puede podar letras acentuadas byte-level del español.',
  },
];

export const STUDY_QUIZ: QuizItem[] = [
  {
    pregunta: '1. ¿Qué significa que el proyecto sea "spec-driven"?',
    respuestaModelo:
      'Que antes de programar pantallas o prompts se definen formalmente las especificaciones verificables: contratos JSON, límites físicos de hardware, presupuesto máximo de tokens y criterios de prueba. El código se construye para cumplir esa especificación.',
  },
  {
    pregunta: '2. ¿Qué es un contrato JSON y por qué se usa JSON?',
    respuestaModelo:
      'Es un acuerdo estricto de estructura, tipos y campos obligatorios (ej. selected_ids, human_intent, constraints) entre UI, agente y servidor. Se usa JSON (JavaScript Object Notation) porque es estándar, compacto y validable automáticamente con Pydantic o JSON Schema.',
  },
  {
    pregunta: '3. ¿Cuál es la diferencia entre un "botón ciego" y Co-Work Real?',
    respuestaModelo:
      'Un botón ciego muta directamente hardware o base de datos saltándose a la IA. En Co-Work Real ningún botón muta estado por su cuenta: todo pasa por contexto -> Skill -> Tool MCP -> freno HITL -> auditoría; si MCP se apaga, el sistema responde HTTP 503.',
  },
  {
    pregunta: '4. ¿Por qué separar MCP Resources de MCP Tools?',
    respuestaModelo:
      'Para aislar lectura segura sin efectos secundarios (rf://hardware/*) de operaciones de cálculo o mutación validadas por esquema Pydantic y sujetas a freno humano HITL.',
  },
  {
    pregunta: '5. ¿Por qué cargar Skills progresivas en vez de un prompt único?',
    respuestaModelo:
      'Porque inyectar todos los datasheets en cada consulta dispara latencia, costo y distracciones. Cargar solo AGENT_BOOTSTRAP.md más la SKILL.md del componente seleccionado ahorra más del 90% de tokens.',
  },
  {
    pregunta: '6. ¿Cómo evitás que el modelo alucine registros SPI de 24 bits o bucles infinitos?',
    respuestaModelo:
      'Prohibiendo el cálculo aritmético al LLM (delegado a calc_and_stage_adf4360_spi), aplicando k_max=3 reintentos, detector SHA-256 de llamadas repetidas y techo estricto de 25.000 tokens.',
  },
  {
    pregunta: '7. ¿Qué pasa si se cae Ollama local y Groq devuelve HTTP 429?',
    respuestaModelo:
      'El cliente unificado OpenAI SDK conmuta en cadena (Ollama -> Groq -> OpenRouter -> Hugging Face -> Guard determinístico RF), dejando constancia de fallback_attempts tanto en la tarjeta HITL como en la auditoría.',
  },
  {
    pregunta: '8. ¿Qué ventaja da aplicar JSON Patch (RFC 6902) en la compuerta HITL?',
    respuestaModelo:
      'Permite al operador auditar operación por operación (/f_lo_mhz, /n_latch_hex) en una tabla Antes vs Después antes de aprobar, y garantiza mutaciones parciales mínimas y trazables.',
  },
  {
    pregunta: '9. ¿Cuándo conviene usar RAG, cuándo Tools y cuándo QLoRA + DPO?',
    respuestaModelo:
      'Tools cuando se requiere cálculo exacto o escritura controlada; RAG (pgvector) para consultar conocimiento extenso actualizado (datasheets); QLoRA + DPO cuando hace falta fijar estilo JSON estricto, reglas de dominio y correr en hardware local pequeño ($0 USD).',
  },
  {
    pregunta: '10. ¿Qué cuidado hay que tener al podar vocabulario en Qwen2.5-3B para español?',
    respuestaModelo:
      'Validar tokens con tok.decode([idx]) para no perder vocales con tilde codificadas en byte-level BPE, soportar merges como lista o texto al reindexar tokenizer.json y actualizar config.vocab_size junto con tie_word_embeddings.',
  },
];
