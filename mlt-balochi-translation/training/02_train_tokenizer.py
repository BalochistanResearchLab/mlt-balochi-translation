#!/usr/bin/env python3
"""
Trains a custom Balochi tokenizer optimized for Gemma-3.
Uses byte-level BPE (Byte-Pair Encoding) on the 2.94M word corpus.

Run this on Google Colab (GPU) or locally (CPU, ~10 min).
"""
import os
from pathlib import Path
from tokenizers import Tokenizer, models, trainers, pre_tokenizers, decoders
from tokenizers.models import BPE

DATA_DIR = Path(__file__).parent / "data" / "processed"
CORPUS = DATA_DIR / "tokenizer_corpus.txt"
OUT_DIR = Path(__file__).parent / "tokenizer"
OUT_DIR.mkdir(exist_ok=True)

print("=" * 60)
print("BAIR: Balochi Tokenizer Training (BPE)")
print("=" * 60)

# Initialize BPE tokenizer
tokenizer = Tokenizer(BPE(unk_token="<unk>"))
tokenizer.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=True)
tokenizer.decoder = decoders.ByteLevel()

# Special tokens for Gemma-3 chat format
special_tokens = [
    "<unk>", "<s>", "</s>", "<pad>",
    "<|user|>", "<|assistant|>", "<|system|>",
    "<|end|>", "<|instruction|>", "<|response|>"
]

# Train
trainer = trainers.BpeTrainer(
    vocab_size=32000,
    special_tokens=special_tokens,
    min_frequency=2,
    show_progress=True,
    initial_alphabet=pre_tokenizers.ByteLevel.alphabet()
)

print(f"\nTraining on corpus: {CORPUS}")
print(f"Target vocab size: 32,000")
print(f"Special tokens: {len(special_tokens)}")
print("This will take a few minutes...\n")

tokenizer.train([str(CORPUS)], trainer)

# Save
tokenizer_path = OUT_DIR / "balochi_tokenizer.json"
tokenizer.save(str(tokenizer_path))

# Test
test_texts = [
    "بَلُوچِی زُبَان وَتِی زُبَان اَنت۔",
    "Balóchi zobán wati zobán ent.",
    "Maná dost kan.",
]

print(f"\n{'='*60}")
print(f"TOKENIZER TEST RESULTS")
print(f"{'='*60}")
for text in test_texts:
    encoded = tokenizer.encode(text)
    decoded = tokenizer.decode(encoded.ids)
    print(f"\n  Input:    {text}")
    print(f"  Tokens:   {len(encoded.tokens)} tokens")
    print(f"  IDs:      {encoded.ids[:10]}...")
    print(f"  Decoded:  {decoded}")

print(f"\n✅ Tokenizer saved to: {tokenizer_path}")
print(f"   Vocab size: {tokenizer.get_vocab_size()}")
