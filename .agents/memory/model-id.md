---
name: HuggingFace model ID
description: Correct model ID for the Balochi-English MarianMT translator
---

**Correct MODEL_ID:** `shehzadkhalid04/bal-eng-latain-translation`

**Wrong MODEL_ID (do not use):** `shehzadkhalid04/opus-mt-en-bal-latin` — this model has no cached files

**Direction tags (confirmed from tokenizer_config.json):**
- `>>bal<<` → output Balochi (input is English)
- `>>en<<` → output English (input is Balochi)

**Why:** The project originally used `bal-eng-latain-translation`. The `opus-mt-en-bal-latin` ID was incorrectly set and has no downloaded weights.

**How to apply:** Keep `MODEL_ID = "shehzadkhalid04/bal-eng-latain-translation"` in `backend/services/translator.py`.
