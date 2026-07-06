import traceback
import re
from pathlib import Path
from typing import Literal
import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
import os


HF_TOKEN = os.getenv("HF_TOKEN")


# ── MODEL CONFIG ──────────────────────────────────────────────────────────────
MODELS_CONFIG = {
    "bal": {
        "repo_id": "shehzadkhalid04/en-bal-latini-v3",
        "subfolder": None,
        "tag": ""
    },
    "en": {
        "repo_id": "shehzadkhalid04/balochi-english-v2",
        "subfolder": None,
        "tag": ""
    }
}


class HuggingFaceTranslator:
    def __init__(self) -> None:
        self._models: dict[str, AutoModelForSeq2SeqLM] = {}
        self._tokenizers: dict[str, AutoTokenizer] = {}
        self._device = "cuda" if torch.cuda.is_available() else "cpu"
        self._load_errors: dict[str, str] = {}
        self._load_all_models()

    def _load_all_models(self) -> None:
        for direction, config in MODELS_CONFIG.items():
            self._load_model(direction, config)

    def _load_model(self, direction: str, config: dict) -> None:
        repo_id = config["repo_id"]
        kwargs = {}
        if config.get("subfolder"):
            kwargs["subfolder"] = config["subfolder"]

        print(f"[translator] Loading '{repo_id}' for direction '{direction}' on '{self._device}'…")
        try:
            self._tokenizers[direction] = AutoTokenizer.from_pretrained(repo_id, **kwargs)
            torch_dtype = torch.float16 if self._device == "cuda" else torch.float32

            model = AutoModelForSeq2SeqLM.from_pretrained(
                repo_id,
                torch_dtype=torch_dtype,
                **kwargs
            ).to(self._device)

            if hasattr(model, "model") and hasattr(model.model, "shared"):
                shared_weight = model.model.shared.weight
                if hasattr(model.model.encoder, "embed_tokens") and model.model.encoder.embed_tokens.weight is not shared_weight:
                    model.model.encoder.embed_tokens.weight = shared_weight
                if hasattr(model.model.decoder, "embed_tokens") and model.model.decoder.embed_tokens.weight is not shared_weight:
                    model.model.decoder.embed_tokens.weight = shared_weight
                if hasattr(model, "lm_head") and model.lm_head.weight is not shared_weight:
                    model.lm_head.weight = shared_weight

            model.eval()
            self._models[direction] = model
            print(f"[translator] Model for '{direction}' loaded ✓")

        except Exception as exc:
            self._load_errors[direction] = str(exc)
            print(f"[translator] ERROR loading model: {exc}")

    def translate(self, text: str, direction: Literal["en", "bal"]) -> str:
        if direction not in MODELS_CONFIG:
            raise ValueError(f"Invalid direction '{direction}'.")

        if direction in self._load_errors:
            raise RuntimeError(f"Model failed: {self._load_errors[direction]}")

        model = self._models.get(direction)
        tokenizer = self._tokenizers.get(direction)

        if model is None or tokenizer is None:
            raise RuntimeError(f"Model for '{direction}' is not loaded.")

        # Split into sentences to ensure context is preserved but within token limits
        # Using a more robust splitting regex
        sentences = re.split(r'(?<=[.!?])\s+', text.strip())
        translated_segments = []

        for sent in sentences:
            if not sent.strip():
                continue

            tag = MODELS_CONFIG[direction]["tag"]
            tagged_text = f"{tag}{sent.strip()}" if tag else sent.strip()

            inputs = tokenizer(
                tagged_text,
                return_tensors="pt",
                truncation=True,
                max_length=512,
            ).to(self._device)

            with torch.no_grad():
                # Increased max_new_tokens to 512 for complete sentences
                output_ids = model.generate(
                    **inputs,
                    max_new_tokens=512,
                    repetition_penalty=1.1,
                    no_repeat_ngram_size=3,
                    num_beams=4,
                    early_stopping=True,
                )

            result = tokenizer.decode(output_ids[0], skip_special_tokens=True)
            translated_segments.append(result)

        return " ".join(translated_segments)

# Initialize production service instance
translator_service = HuggingFaceTranslator()
