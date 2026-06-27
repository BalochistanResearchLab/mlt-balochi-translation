import traceback
import re
from pathlib import Path
from typing import Literal
import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

# ── MODEL CONFIG ──────────────────────────────────────────────────────────────
MODELS_CONFIG = {
    "bal": {
        "repo_id": "shehzadkhalid04/en-bal-latini-v3",
        "subfolder": None,  # Set to a string path if weights live inside a subdirectory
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

        # Build kwargs dynamically to prevent passing explicit None types to HF Hub
        kwargs = {}
        if config.get("subfolder"):
            kwargs["subfolder"] = config["subfolder"]

        print(f"[translator] Loading '{repo_id}' (kwargs: {kwargs}) for direction '{direction}' on '{self._device}'…")
        try:
            # 1. Resolve Tokenizer Setup Safely
            self._tokenizers[direction] = AutoTokenizer.from_pretrained(repo_id, **kwargs)
            print(f"[translator] Tokenizer for '{direction}' loaded OK")

            # 2. Resolve Model Setup (Optimize precision handling if VRAM is accessible)
            torch_dtype = torch.float16 if self._device == "cuda" else torch.float32

            model = AutoModelForSeq2SeqLM.from_pretrained(
                repo_id,
                torch_dtype=torch_dtype,
                **kwargs
            ).to(self._device)

            # 3. Secure Internal Weight Projections/Tying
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
            print(f"[translator] ERROR loading model for '{direction}': {exc}")
            traceback.print_exc()

    def translate(self, text: str, direction: Literal["en", "bal"]) -> str:
        """
        Translates text line-by-line to preserve structure, spacing,
        and prevent tokenizer truncation drops across large blocks.
        """
        if direction not in MODELS_CONFIG:
            raise ValueError(f"Invalid direction '{direction}'. Use 'en' or 'bal'.")

        if direction in self._load_errors:
            raise RuntimeError(
                f"Model for '{direction}' failed to load: {self._load_errors[direction]}"
            )

        model = self._models.get(direction)
        tokenizer = self._tokenizers.get(direction)

        if model is None or tokenizer is None:
            raise RuntimeError(f"Model for '{direction}' is not loaded.")

        raw_lines = text.splitlines()
        translated_lines = []

        for line in raw_lines:
            # Maintain structural formatting newlines intact without processing empty strings
            if not line.strip():
                translated_lines.append("")
                continue

            tag = MODELS_CONFIG[direction]["tag"]
            tagged_text = f"{tag}{line.strip()}" if tag else line.strip()

            inputs = tokenizer(
                tagged_text,
                return_tensors="pt",
                truncation=True,
                max_length=512,
            ).to(self._device)

            with torch.no_grad():
                output_ids = model.generate(
                    **inputs,
                    max_new_tokens=256,
                    repetition_penalty=1.15,
                    no_repeat_ngram_size=3,
                    num_beams=4,
                    early_stopping=True,
                )

            result = tokenizer.decode(output_ids[0], skip_special_tokens=True)
            translated_lines.append(result)

        return "\n".join(translated_lines)


def split_into_chunks(text: str, max_chars: int = 1000) -> list[str]:
    words = text.split()
    chunks = []
    current = []

    for word in words:
        current.append(word)
        if len(" ".join(current)) >= max_chars:
            chunks.append(" ".join(current))
            current = []

    if current:
        chunks.append(" ".join(current))

    return chunks


# Initialize production service instance
translator_service = HuggingFaceTranslator()

if __name__ == "__main__":
    print("\n--- Running Backend Inference Smoke Test ---")
    try:
        output = translator_service.translate(
            "Hello! Let's verify that the translation backend runs perfectly.",
            direction="bal"
        )
        print(f"Resulting Translation:\n{output}")
    except Exception as e:
        print(f"💥 Live test run triggered an issue: {e}")