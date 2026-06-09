"""
Translation service — downloads the MarianMT model from a subdirectory
inside the HF repo ('balochi_model_final/') and runs inference locally.

Files are cached in ~/.cache/huggingface after the first download.
"""

import traceback
from pathlib import Path
from typing import Literal

import torch
from huggingface_hub import hf_hub_download
from transformers import MarianMTModel, MarianTokenizer
from fastapi import HTTPException # Import HTTPException

MODEL_ID = "shehzadkhalid04/balochi-latani"
SUBFOLDER = "balochi_model_final"

REPO_FILES = [
    "config.json",
    "generation_config.json",
    "model.safetensors",
    "source.spm",
    "target.spm",
    "special_tokens_map.json",
    "tokenizer_config.json",
    "vocab.json",
]

DIRECTION_TAG: dict[str, str] = {
    "en": ">>en<<",    # Balochi → English
    "bal": ">>bal<<",  # English → Balochi
}


class HuggingFaceTranslator:
    def __init__(self) -> None:
        self._model: MarianMTModel | None = None
        self._tokenizer: MarianTokenizer | None = None
        self._device = "cuda" if torch.cuda.is_available() else "cpu"
        self._load_error: str | None = None
        self._load_model()

    def _load_model(self) -> None:
        print(f"[translator] Loading model '{MODEL_ID}/{SUBFOLDER}' on device '{self._device}'…")
        try:
            local_dir: Path | None = None
            for filename in REPO_FILES:
                local_path = hf_hub_download(
                    repo_id=MODEL_ID,
                    filename=f"{SUBFOLDER}/{filename}",
                )
                if local_dir is None:
                    local_dir = Path(local_path).parent
                print(f"[translator]   ✓ {filename}")

            print(f"[translator] Local model dir: {local_dir}")

            self._tokenizer = MarianTokenizer.from_pretrained(str(local_dir))
            print("[translator] Tokenizer loaded OK")

            self._model = MarianMTModel.from_pretrained(str(local_dir)).to(self._device)
            self._model.eval()
            print("[translator] Model loaded successfully ✓")

        except Exception as exc:
            self._load_error = str(exc)
            print(f"[translator] ERROR loading model: {exc}")
            traceback.print_exc()

    def translate(self, text: str, direction: Literal["en", "bal"]) -> str:
        if direction == "en":
            raise HTTPException(
                status_code=400,
                detail="Balochi input is coming soon. Currently only English → Balochi is supported."
            )

        if self._load_error:
            raise RuntimeError(f"Model failed to load: {self._load_error}.")
        if self._model is None or self._tokenizer is None:
            raise RuntimeError("Model is not loaded yet. Please try again in a moment.")
        if direction not in DIRECTION_TAG:
            raise ValueError(
                f"Invalid direction '{direction}'. Use 'en' (Balochi→English) or 'bal' (English→Balochi)."
            )

        tagged_text = f"{DIRECTION_TAG[direction]}{text}"

        inputs = self._tokenizer(
            tagged_text,
            return_tensors="pt",
            truncation=True,
            max_length=512,
        ).to(self._device)

        with torch.no_grad():
            output_ids = self._model.generate(**inputs, max_new_tokens=256)

        result = self._tokenizer.decode(output_ids[0], skip_special_tokens=True)

        if not result or not result.strip():
            raise RuntimeError(
                f"Model returned empty output for: {text!r}. "
                "This direction may not be supported by the model."
            )

        return result


# Singleton — imported by main.py
translator_service = HuggingFaceTranslator()