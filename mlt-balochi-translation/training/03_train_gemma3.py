#!/usr/bin/env python3
"""
Fine-tunes Gemma-3 (4B or 2B) on the Balochi instruction dataset.

RUN THIS ON GOOGLE COLAB (GPU required):
1. Upload the 'training' folder to Colab
2. Select Runtime > T4 GPU
3. Run: !pip install -q transformers datasets peft traccelerate bitsandbytes
4. Run this script: python 03_train_gemma3.py
"""
import os
import json
import torch
from pathlib import Path
from datasets import Dataset
from transformers import (
    AutoTokenizer,
    AutoModelForCausalLM,
    TrainingArguments,
    Trainer,
    DataCollatorForLanguageModeling
)
from peft import LoraConfig, get_peft_model, prepare_int4_kernel

# ============ CONFIGURATION ============
MODEL_NAME = "google/gemma-3-4b-it"  # or "google/gemma-3-2b-it" for smaller
DATA_DIR = Path(__file__).parent / "data" / "processed"
OUTPUT_DIR = Path(__file__).parent / "model_output"
BAIR_TOKENIZER = Path(__file__).parent / "tokenizer" / "balochi_tokenizer.json"

# LoRA config (efficient fine-tuning, fits on T4 GPU)
LORA_R = 16
LORA_ALPHA = 32
LORA_DROPOUT = 0.05

# Training config
BATCH_SIZE = 2
GRAD_ACCUM = 4
LEARNING_RATE = 2e-4
EPOCHS = 3
MAX_SEQ_LEN = 512

print("=" * 60)
print("BAIR: Gemma-3 Fine-tuning for Balochi")
print("=" * 60)
print(f"Base model: {MODEL_NAME}")
print(f"LoRA rank:  {LORA_R}")
print(f"Batch size: {BATCH_SIZE} x {GRAD_ACCUM} = {BATCH_SIZE*GRAD_ACCUM}")
print(f"Epochs:     {EPOCHS}")

# ============ STEP 1: LOAD DATA ============
print("\n--- Loading dataset ---")

def load_jsonl(path):
    data = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            data.append(json.loads(line))
    return data

train_raw = load_jsonl(DATA_DIR / "train.jsonl")
val_raw = load_jsonl(DATA_DIR / "val.jsonl")

print(f"  Train: {len(train_raw):,} pairs")
print(f"  Val:   {len(val_raw):,} pairs")

# ============ STEP 2: FORMAT FOR GEMMA CHAT ============
GEMMA_TEMPLATE = """<start_of_turn>user
{instruction}
{input}<end_of_turn>
<start_of_turn>model
{output}<end_of_turn>"""

def format_example(example):
    """Format instruction pair into Gemma chat format."""
    text = GEMMA_TEMPLATE.format(
        instruction=example["instruction"],
        input=example.get("input", ""),
        output=example["output"]
    )
    return {"text": text}

train_ds = Dataset.from_list([format_example(e) for e in train_raw])
val_ds = Dataset.from_list([format_example(e) for e in val_raw])

print(f"\nSample formatted example:")
print(train_ds[0]["text"][:200] + "...")

# ============ STEP 3: LOAD MODEL + TOKENIZER ============
print("\n--- Loading Gemma-3 model ---")
print("This requires GPU and HuggingFace access token.")
print("Set HF_TOKEN environment variable in Colab.\n")

# Load tokenizer
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token

# Load model in 4-bit (fits on T4 16GB)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_NAME,
    torch_dtype=torch.float16,
    device_map="auto",
    load_in_4bit=True,
)

# ============ STEP 4: APPLY LoRA ============
print("\n--- Applying LoRA adapters ---")
lora_config = LoraConfig(
    r=LORA_R,
    lora_alpha=LORA_ALPHA,
    lora_dropout=LORA_DROPOUT,
    bias="none",
    task_type="CAUSAL_LM",
    target_modules=["q_proj", "v_proj", "k_proj", "o_proj"]
)
model = get_peft_model(model, lora_config)
model.print_trainable_parameters()

# ============ STEP 5: TOKENIZE ============
def tokenize_fn(examples):
    """Tokenize the formatted text."""
    result = tokenizer(
        examples["text"],
        truncation=True,
        max_length=MAX_SEQ_LEN,
        padding=False,
    )
    result["labels"] = result["input_ids"].copy()
    return result

print("\n--- Tokenizing dataset ---")
train_tokenized = train_ds.map(tokenize_fn, batched=True, remove_columns=["text"])
val_tokenized = val_ds.map(tokenize_fn, batched=True, remove_columns=["text"])

# ============ STEP 6: TRAIN ============
print("\n--- Starting training ---")
training_args = TrainingArguments(
    output_dir=str(OUTPUT_DIR),
    num_train_epochs=EPOCHS,
    per_device_train_batch_size=BATCH_SIZE,
    per_device_eval_batch_size=BATCH_SIZE,
    gradient_accumulation_steps=GRAD_ACCUM,
    warmup_steps=50,
    learning_rate=LEARNING_RATE,
    fp16=True,
    logging_steps=10,
    eval_strategy="steps",
    eval_steps=100,
    save_steps=200,
    load_best_model_at_end=True,
    save_total_limit=2,
    report_to="none",
)

data_collator = DataCollatorForLanguageModeling(
    tokenizer=tokenizer,
    mlm=False,
)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_tokenized,
    eval_dataset=val_tokenized,
    data_collator=data_collator,
)

print("Starting training loop...")
trainer.train()

# ============ STEP 7: SAVE MODEL ============
print("\n--- Saving model ---")
model.save_pretrained(OUTPUT_DIR / "bair-balochi-lora")
tokenizer.save_pretrained(OUTPUT_DIR / "bair-balochi-lora")

print(f"\n{'='*60}")
print(f"✅ TRAINING COMPLETE!")
print(f"{'='*60}")
print(f"  Model saved to: {OUTPUT_DIR / 'bair-balochi-lora'}")
print(f"  This is a LoRA adapter for Gemma-3.")
print(f"\n  To use in your app:")
print(f"    1. Upload to HuggingFace Hub")
print(f"    2. Update backend/services/translator.py")
print(f"\n  To merge LoRA with base model (for standalone use):")
print(f"    model = model.merge_and_unload()")
print(f"    model.save_pretrained('bair-balochi-full')")
