#!/usr/bin/env python3
"""Processes the 1.84M word Balochi corpus into a comprehensive knowledge base."""
import os, json, re
from collections import defaultdict, Counter
from pathlib import Path

CORPUS_DIR = Path(__file__).parent / "corpus"
OUTPUT_DIR = Path(__file__).parent

print("=" * 60)
print("BAIR CORPUS PROCESSOR — Building Knowledge Base")
print("=" * 60)

# 1. Load all text
all_text = []
file_stats = {}
for f in sorted(CORPUS_DIR.glob("*.txt")):
    text = f.read_text(encoding="utf-8", errors="ignore")
    words = len(text.split())
    all_text.append(text)
    file_stats[f.name] = {"words": words, "chars": len(text)}
    print(f"  {f.name[:50]:50s} {words:>8,} words")

full_text = "\n".join(all_text)
total_words = len(full_text.split())
print(f"\nTotal corpus: {total_words:,} words")

# 2. Word frequency analysis
words = re.findall(r'[^\s<>]+', full_text.lower())
word_freq = Counter(words)
clean_freq = Counter()
for w, c in word_freq.items():
    w_clean = w.strip('.,!?؛،""''()[]{}:;–—…«»')
    if len(w_clean) >= 2 and not w_clean.isdigit():
        clean_freq[w_clean] = c

top_words = dict(clean_freq.most_common(8000))

# 3. Extract common phrases
phrase_freq = Counter()
sentences = re.split(r'[.!?؟\n]+', full_text)
for sent in sentences:
    words_in_sent = [w.strip('.,!?؛،""''()[]{}:;') for w in sent.split() if len(w) >= 2]
    for n in [2, 3]:
        for i in range(len(words_in_sent) - n + 1):
            phrase = " ".join(words_in_sent[i:i+n])
            if len(phrase) >= 5:
                phrase_freq[phrase] += 1

top_phrases = {p: c for p, c in phrase_freq.most_common(5000) if c >= 3}

# 4. Build sentence index
sentence_list = []
for sent in sentences:
    sent = sent.strip()
    if 10 <= len(sent) <= 200 and not sent.isdigit():
        sentence_list.append(sent)
        if len(sentence_list) >= 50000:
            break

# 5. Save
os.makedirs(OUTPUT_DIR, exist_ok=True)

with open(OUTPUT_DIR / "balochi_word_freq.json", "w", encoding="utf-8") as f:
    json.dump(top_words, f, ensure_ascii=False)
with open(OUTPUT_DIR / "balochi_phrases.json", "w", encoding="utf-8") as f:
    json.dump(top_phrases, f, ensure_ascii=False)
with open(OUTPUT_DIR / "balochi_sentences.json", "w", encoding="utf-8") as f:
    json.dump(sentence_list[:20000], f, ensure_ascii=False)

print(f"\n=== COMPLETE ===")
print(f"  Words: {total_words:,} | Unique: {len(clean_freq):,}")
print(f"  Phrases: {len(top_phrases):,} | Sentences: {len(sentence_list):,}")
