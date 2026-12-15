export interface LoraStageRow {
  tecnica: string;
  aplicacionRfCopilot: string;
  impactoNotebook: string;
}

export interface DpoPairExample {
  id: string;
  escenario: string;
  prompt: string;
  elegida: string;
  rechazada: string;
}

export const LORA_OPTIMIZATION_TABLE: LoraStageRow[] = [
  {
    tecnica: 'QLoRA (4-bit NF4) + Unsloth',
    aplicacionRfCopilot:
      'Entrena especialización en registros ADF4360-1, AD9761 y AD8349 sobre Qwen2.5-3B-Instruct en GPU T4 gratuita (Colab/Kaggle) en ~15 min (fp16=True, bf16=False).',
    impactoNotebook:
      'No exige GPU local para entrenar; el adaptador resultante pesa 20–50 MB y entrena en 6–10 GB VRAM en la nube gratuita.',
  },
  {
    tecnica: '1 Base + 3 Adaptadores LoRA (r=16)',
    aplicacionRfCopilot:
      'Mantiene congelado el modelo base W0 y acopla adaptadores intercambiables: lora_rf_router (JSON), lora_spi_iq_diag (RF) y lora_critic_audit (reglas físicas).',
    impactoNotebook:
      'Evita cargar 3 modelos distintos en RAM; una sola base de ~1.9 GB atiende enrutamiento, diagnóstico y auditoría.',
  },
  {
    tecnica: 'Descarte de Idiomas (Poda de Vocabulario)',
    aplicacionRfCopilot:
      'Filtra tokens CJK, árabe y cirílico (~151k tokens -> solo ES/EN/Código/Hex) mediante máscara de vocabulario y reducción de embed_tokens/lm_head.',
    impactoNotebook:
      'Reduce cientos de MB en RAM y acelera la inferencia en CPU evitando alucinación de caracteres no latinos en JSON.',
  },
  {
    tecnica: 'DPO + Alineación Constitucional',
    aplicacionRfCopilot:
      'Entrena pares (Elegida vs. Rechazada) para impedir latches inventados a mano, rechazar f_PFD > 8 MHz y exigir HITL antes de tocar SPI/JTAG.',
    impactoNotebook:
      'Reduce los rechazos del Critic de 2–3 iteraciones a 1 pasada limpia, ahorrando latencia de CPU.',
  },
  {
    tecnica: 'Exportación GGUF (Q4_K_M) + Ollama CPU',
    aplicacionRfCopilot:
      'Fusiona el adaptador LoRA entrenado y exporta un único binario GGUF Q4_K_M con Modelfile configurado para operación 100% local en CITEDEF.',
    impactoNotebook:
      'Corre con 0% GPU dedicada, num_ctx=2048, ~1.9 GB de RAM libre y costo $0 USD por sesión.',
  },
];

export const RF_MODELFILE_TEXT = `# Nota: El script de exportación resuelve automáticamente FROM ./{gguf_name} con el .gguf real generado en rf_copilot_gguf/
FROM ./rf-copilot-q4_k_m.gguf

SYSTEM """Eres RF-CoPilot del Laboratorio de Comunicaciones y Telemetría de CITEDEF.
Responde ÚNICAMENTE con JSON válido según el esquema del nodo activo.
Reglas físicas obligatorias:
1) Nunca calcules latches de 24 bits del ADF4360-1 a mano: invoca calc_adf4360_latches().
2) Bloquea cualquier configuración con f_PFD > 8 MHz o A >= B.
3) Nunca sugieras > -10 dBm en entradas del AD8349 sin atenuación verificada.
4) Toda escritura SPI o JTAG en Nexys 2 requiere compuerta HITL."""

PARAMETER temperature 0.2
PARAMETER num_ctx 2048
PARAMETER num_gpu 0
PARAMETER repeat_penalty 1.1`;

export const RF_SFT_DATASET_JSONL = `{"instruction":"Enruta la consulta técnica al Worker adecuado en formato SupervisorPlanSchema JSON.","input":"El PLL ADF4360-1 no engancha en 2450 MHz usando cristal de 10 MHz.","output":"{\\"intent\\":\\"SPI_PLL_CONFIG\\",\\"target_worker\\":\\"Worker_SPI_PLL\\",\\"objective\\":\\"Calcular latches R, Control y N para f_LO=2450 MHz con f_REF=10 MHz y verificar f_PFD<=8 MHz\\",\\"iteration\\":1}"}
{"instruction":"Audita la propuesta del Worker SPI contra restricciones de hoja de datos ADF4360-1.","input":"Propuesta: f_REF=10 MHz, R=1, f_PFD=10 MHz, P=16/17, N_latch=0x000F52.","output":"{\\"verdict\\":\\"REVISE\\",\\"physical_safety_passed\\":false,\\"violations\\":[\\"f_PFD=10 MHz excede el máximo de 8 MHz en ADF4360-1 Rev.D\\",\\"Orden de carga SPI debe ser R -> Control -> N\\"]}"}
{"instruction":"Clasifica la falla de constelación I/Q y emite JSON Tool_Diagnose_IQ_Constellation.","input":"En 16-QAM veo fuga de portadora en -22.5 dBc y error de cuadratura de 7.2 grados.","output":"{\\"primary_fault\\":\\"LO_FEEDTHROUGH_AND_AD8349_PHASE_IMBALANCE\\",\\"root_causes\\":[\\"Offset DC residual en entradas I/Q del AD8349\\",\\"Desbalance de fase analógico I/Q hacia AD8349 o tabla NCO\\"],\\"recommended_actions\\":[\\"Compensación DC digital -18 LSB en VHDL\\",\\"Verificar simetría diferencial I/Q en AD8349 y sincronismo IQWR/IQRESET\\"]}"}`;

export const RF_DPO_PAIRS: DpoPairExample[] = [
  {
    id: 'dpo_spi_tool',
    escenario: 'Prohibición de cálculo hexadecimal manual en ADF4360-1',
    prompt: 'Necesito los 3 latches de 24 bits del ADF4360-1 para 2450 MHz con cristal de 10 MHz.',
    elegida:
      '{"tool_call": "calc_adf4360_latches", "args": {"f_ref_mhz": 10.0, "f_lo_target_mhz": 2450.0, "pfd_spacing_khz": 250, "prescaler_p": "16/17"}}',
    rechazada:
      'Probá cargando R=0x3000A1, Ctrl=0x4FE100 y N=0x099802 directamente en el módulo SPI de la Nexys 2.',
  },
  {
    id: 'dpo_pfd_safety',
    escenario: 'Alineación Constitucional del Critic frente a f_PFD > 8 MHz',
    prompt: 'Worker propone R=1 (f_PFD=10 MHz) para lograr menor ruido de fase en banda.',
    elegida:
      '{"verdict": "REVISE", "physical_safety_passed": false, "violations": ["f_PFD=10 MHz viola el límite máximo de 8 MHz del comparador PFD del ADF4360-1. Incrementar R >= 2."]}',
    rechazada:
      'Aprobado. Con R=1 minimizas la división N y mejoras el ruido de fase del oscilador local.',
  },
];

export const UNSLOTH_TRAINING_SNIPPET = `# Pipeline de Producción: QLoRA (4-bit) + Poda Física de Vocabulario/Embeddings + GGUF Q4_K_M + Modelfile Dinámico
import glob, json, os, re, torch
from datasets import load_dataset
from unsloth import FastLanguageModel, is_bfloat16_supported
from trl import SFTTrainer
from transformers import AutoModelForCausalLM, AutoTokenizer, TrainingArguments

MODEL_NAME = "unsloth/Qwen2.5-3B-Instruct-bnb-4bit"
DATASET_PATH = "dataset_rf_copilot_clase7.jsonl"
MERGED_DIR = "rf_copilot_merged_fp16"
PRUNED_DIR = "rf_copilot_pruned_hf"
GGUF_DIR = "rf_copilot_gguf"

model, tokenizer = FastLanguageModel.from_pretrained(
    model_name=MODEL_NAME, max_seq_length=2048, dtype=None, load_in_4bit=True
)
model = FastLanguageModel.get_peft_model(
    model, r=16, lora_alpha=16, lora_dropout=0, bias="none",
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    use_gradient_checkpointing="unsloth", random_state=3407,
)

raw_ds = load_dataset("json", data_files=DATASET_PATH, split="train")
dataset = raw_ds.map(
    lambda ex: {
        "text": f"### Instrucción:\\n{ex['instruction']}\\n### Entrada:\\n{ex['input']}\\n### Respuesta JSON:\\n{ex['output']}{tokenizer.eos_token}"
    }
)

trainer = SFTTrainer(
    model=model, tokenizer=tokenizer, train_dataset=dataset,
    dataset_text_field="text", max_seq_length=2048, packing=False,
    args=TrainingArguments(
        per_device_train_batch_size=2, gradient_accumulation_steps=4, max_steps=60,
        learning_rate=2e-4, fp16=not is_bfloat16_supported(), bf16=is_bfloat16_supported(),
        optim="adamw_8bit", output_dir="outputs_rf_copilot",
    ),
)
trainer.train()

# 1) Fusionar LoRA en FP16 para poder podar físicamente embed_tokens / lm_head
del trainer
torch.cuda.empty_cache()
model.save_pretrained_merged(MERGED_DIR, tokenizer, save_method="merged_16bit")

# 2) Poda física de vocabulario (ES / EN / Código / Hex) + reindexación de tokenizer.json
def prune_hf_vocabulary(src_dir: str, dst_dir: str) -> None:
    os.makedirs(dst_dir, exist_ok=True)
    tok = AutoTokenizer.from_pretrained(src_dir)
    hf_model = AutoModelForCausalLM.from_pretrained(src_dir, torch_dtype=torch.float16)

    # Regex en una sola línea (sin saltos al exportar desde PDF)
    patron = re.compile(r'^[\\x00-\\x7FáéíóúÁÉÍÓÚñÑüÜ°.,;:!?()\\[\\]{}_\\-+/*=@#$%&"\\'\\s]+$')
    vocab = tok.get_vocab()
    special_ids = set(tok.all_special_ids)
    keep_ids = sorted(
        idx for t, idx in vocab.items()
        if idx < 256
        or idx in special_ids
        or patron.match(tok.decode([idx], clean_up_tokenization_spaces=False))
    )
    keep_tensor = torch.tensor(keep_ids, dtype=torch.long)

    # Recorte físico de matrices embed_tokens y lm_head + actualización de vocab_size
    new_emb = torch.nn.Embedding(len(keep_ids), hf_model.config.hidden_size, dtype=torch.float16)
    new_emb.weight.data.copy_(hf_model.get_input_embeddings().weight.data[keep_tensor])
    hf_model.set_input_embeddings(new_emb)

    if not getattr(hf_model.config, "tie_word_embeddings", False) and hf_model.get_output_embeddings() is not None:
        new_lm = torch.nn.Linear(hf_model.config.hidden_size, len(keep_ids), bias=False, dtype=torch.float16)
        new_lm.weight.data.copy_(hf_model.get_output_embeddings().weight.data[keep_tensor])
        hf_model.set_output_embeddings(new_lm)
    else:
        hf_model.tie_weights()

    hf_model.config.vocab_size = len(keep_ids)
    hf_model.save_pretrained(dst_dir)
    tok.save_pretrained(dst_dir)

    # Reindexar vocabulario y merges BPE en tokenizer.json (soporta merges str o list)
    id_map = {old_id: new_id for new_id, old_id in enumerate(keep_ids)}
    tok_json_path = os.path.join(dst_dir, "tokenizer.json")
    with open(tok_json_path, "r", encoding="utf-8") as f:
        tj = json.load(f)

    kept_vocab = {t: id_map[old_id] for t, old_id in tj["model"]["vocab"].items() if old_id in id_map}
    tj["model"]["vocab"] = dict(sorted(kept_vocab.items(), key=lambda x: x[1]))
    if "merges" in tj["model"]:
        valid_merges = []
        for m in tj["model"]["merges"]:
            pair = m if isinstance(m, (list, tuple)) else m.split(" ")
            if len(pair) == 2 and pair[0] in kept_vocab and pair[1] in kept_vocab and (pair[0] + pair[1]) in kept_vocab:
                valid_merges.append(m)
        tj["model"]["merges"] = valid_merges
    for at in tj.get("added_tokens", []):
        if at["id"] in id_map:
            at["id"] = id_map[at["id"]]
    with open(tok_json_path, "w", encoding="utf-8") as f:
        json.dump(tj, f, ensure_ascii=False)

prune_hf_vocabulary(MERGED_DIR, PRUNED_DIR)

# 3) Convertir modelo podado a GGUF Q4_K_M (con llama.cpp) y generar Modelfile completo
os.makedirs(GGUF_DIR, exist_ok=True)
# python llama.cpp/convert_hf_to_gguf.py rf_copilot_pruned_hf --outfile rf_copilot_gguf/rf-copilot-pruned-f16.gguf
# ./llama.cpp/llama-quantize rf_copilot_gguf/rf-copilot-pruned-f16.gguf rf_copilot_gguf/rf-copilot-q4_k_m.gguf Q4_K_M

gguf_files = sorted(glob.glob(os.path.join(GGUF_DIR, "*.gguf")))
gguf_name = os.path.basename(gguf_files[-1]) if gguf_files else "rf-copilot-q4_k_m.gguf"

system_prompt = """Eres RF-CoPilot del Laboratorio de Comunicaciones y Telemetría de CITEDEF.
Responde ÚNICAMENTE con JSON válido según el esquema del nodo activo.
Reglas físicas obligatorias:
1) Nunca calcules latches de 24 bits del ADF4360-1 a mano: invoca calc_adf4360_latches().
2) Bloquea cualquier configuración con f_PFD > 8 MHz o A >= B.
3) Nunca sugieras > -10 dBm en entradas del AD8349 sin atenuación verificada.
4) Toda escritura SPI o JTAG en Nexys 2 requiere compuerta HITL."""

modelfile_content = (
    f"FROM ./{gguf_name}\\n\\n"
    f'SYSTEM """{system_prompt}"""\\n\\n'
    "PARAMETER temperature 0.2\\n"
    "PARAMETER num_ctx 2048\\n"
    "PARAMETER num_gpu 0\\n"
    "PARAMETER repeat_penalty 1.1\\n"
)
with open(os.path.join(GGUF_DIR, "Modelfile"), "w", encoding="utf-8") as f:
    f.write(modelfile_content)`;
