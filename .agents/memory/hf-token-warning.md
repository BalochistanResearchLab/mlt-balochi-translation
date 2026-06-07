---
name: HF_TOKEN warning on backend startup
description: Cosmetic warning from huggingface_hub on backend restart; model loads fine anyway
---

On every backend restart, this warning appears in logs:
> Warning: You are sending unauthenticated requests to the HF Hub. Please set a HF_TOKEN to enable higher rate limits and faster downloads.

**Why it appears:** The huggingface_hub library checks for the token before `hf_login()` is called (at import time), so the first request shows unauthenticated. The `HF_TOKEN` secret IS set in Replit Secrets.

**Impact:** None — the model `shehzadkhalid04/bal-eng-latain-translation` is public. It loads successfully with 100% weight loading.

**Fix if annoying:** Set `os.environ['HUGGING_FACE_HUB_TOKEN'] = token` BEFORE importing transformers. Currently the import happens at module load, so hf_login() runs after the check.

**How to apply:** Treat this as a known cosmetic warning. Only investigate if the model fails to load or rate-limit errors appear.
