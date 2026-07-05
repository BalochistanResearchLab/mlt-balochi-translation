#!/usr/bin/env python3
"""
Prepares Balochi corpus for Gemma-3 instruction fine-tuning.
Creates:
1. Training dataset (JSONL format)
2. Validation dataset 
3. Tokenizer training corpus
"""
import os
import json
import random
from pathlib import Path
from collections import defaultdict

RAW_DIR = Path(__file__).parent / "data" / "raw"
OUT_DIR = Path(__file__).parent / "data" / "processed"
OUT_DIR.mkdir(parents=True, exist_ok=True)

print("=" * 60)
print("BAIR: Dataset Preparation for Gemma-3 Fine-tuning")
print("=" * 60)

# Load all text
all_texts = []
for f in sorted(RAW_DIR.glob("*.txt")):
    text = f.read_text(encoding="utf-8", errors="ignore")
    all_texts.append(text)
    print(f"  Loaded: {f.name} ({len(text.split()):,} words)")

full_text = "\n\n".join(all_texts)
total_words = len(full_text.split())
print(f"\nTotal corpus: {total_words:,} words")

# Split into sentences/passages
passages = []
for text in all_texts:
    # Split by double newlines (paragraphs) and sentences
    paragraphs = text.split("\n\n")
    for para in paragraphs:
        para = para.strip()
        if len(para) >= 50:  # Minimum length
            passages.append(para)

print(f"Passages extracted: {len(passages):,}")

# Generate instruction-response pairs
# Strategy: Create diverse instruction types from the monolingual corpus

instruction_pairs = []

# Type 1: Completion tasks (predict next sentence)
print("\nGenerating completion pairs...")
for i, passage in enumerate(passages):
    sentences = passage.split(". ")
    if len(sentences) >= 3:
        # Use first half as instruction, second half as response
        mid = len(sentences) // 2
        instruction = ". ".join(sentences[:mid]).strip()
        response = ". ".join(sentences[mid:]).strip()
        if len(instruction) > 30 and len(response) > 30:
            instruction_pairs.append({
                "instruction": "اِی گَپَا دَرَست کَن (Continue this text):",
                "input": instruction[:500],
                "output": response[:500],
                "type": "completion"
            })

# Type 2: Translation-like pairs (from translations file)
print("Generating translation pairs...")
trans_file = RAW_DIR / "04-Balochi Translations Collection - 146946.txt"
if trans_file.exists():
    trans_text = trans_file.read_text(encoding="utf-8", errors="ignore")
    lines = trans_text.strip().split("\n")
    for line in lines:
        if "—" in line or " - " in line or ":" in line:
            for sep in [" — ", " - ", " : "]:
                if sep in line:
                    parts = line.split(sep, 1)
                    if len(parts) == 2 and len(parts[0]) > 5 and len(parts[1]) > 5:
                        instruction_pairs.append({
                            "instruction": "Translate to Balochi:",
                            "input": parts[0].strip()[:300],
                            "output": parts[1].strip()[:300],
                            "type": "translation"
                        })
                    break

# Type 3: Question-Answer from dictionary
print("Generating Q&A pairs from dictionary...")
dict_file = RAW_DIR / "BalochiDataset-4-Dictionarywordsmeaning-1887774.txt"
if dict_file.exists():
    dict_text = dict_file.read_text(encoding="utf-8", errors="ignore")
    for line in dict_text.split("\n"):
        line = line.strip()
        for sep in [" : ", " - ", " = ", " ="]:
            if sep in line:
                parts = line.split(sep, 1)
                if len(parts) == 2:
                    word = parts[0].strip()
                    meaning = parts[1].strip()
                    if 2 <= len(word) <= 50 and len(meaning) >= 5:
                        instruction_pairs.append({
                            "instruction": f"'{word}' ءِ مَعنَا چِیہ اَنت؟",
                            "input": "",
                            "output": f"{word}: {meaning}",
                            "type": "qa"
                        })
                break

# Type 4: Summary/paraphrase tasks
print("Generating summary pairs...")
for passage in passages[:5000]:  # Limit to 5K
    if len(passage) > 200:
        sentences = passage.split(". ")
        if len(sentences) >= 4:
            # Take first 1-2 sentences as summary
            summary = ". ".join(sentences[:2]).strip()
            instruction_pairs.append({
                "instruction": "اِی مَتن ءِ خُلَاسَہ بَیَن کَن (Summarize this):",
                "input": passage[:800],
                "output": summary[:300],
                "type": "summary"
            })

# Shuffle
random.seed(42)
random.shuffle(instruction_pairs)

# Split: 90% train, 10% validation
split_idx = int(len(instruction_pairs) * 0.9)
train_data = instruction_pairs[:split_idx]
val_data = instruction_pairs[split_idx:]

# Save as JSONL
train_path = OUT_DIR / "train.jsonl"
with open(train_path, "w", encoding="utf-8") as f:
    for item in train_data:
        f.write(json.dumps(item, ensure_ascii=False) + "\n")

val_path = OUT_DIR / "val.jsonl"
with open(val_path, "w", encoding="utf-8") as f:
    for item in val_data:
        f.write(json.dumps(item, ensure_ascii=False) + "\n")

print(f"\n{'='*60}")
print(f"DATASET PREPARATION COMPLETE")
print(f"{'='*60}")
print(f"  Total instruction pairs: {len(instruction_pairs):,}")
print(f"  Training pairs:          {len(train_data):,}")
print(f"  Validation pairs:        {len(val_data):,}")

# Type distribution
type_counts = defaultdict(int)
for item in instruction_pairs:
    type_counts[item["type"]] += 1
print(f"\n  By type:")
for t, c in sorted(type_counts.items(), key=lambda x: -x[1]):
    print(f"    {t}: {c:,}")

print(f"\n  Train file: {train_path}")
print(f"  Val file:   {val_path}")

# Build tokenizer training corpus (plain text, one document per line)
print(f"\n--- Building tokenizer corpus ---")
tok_path = OUT_DIR / "tokenizer_corpus.txt"
with open(tok_path, "w", encoding="utf-8") as f:
    for passage in passages:
        # Clean and write
        clean = " ".join(passage.split())  # Normalize whitespace
        if len(clean) > 50:
            f.write(clean + "\n")

print(f"  Tokenizer corpus: {tok_path}")
print(f"  Size: {tok_path.stat().st_size / 1024 / 1024:.1f} MB")
print(f"\n✅ Ready for tokenizer training and Gemma-3 fine-tuning!")
