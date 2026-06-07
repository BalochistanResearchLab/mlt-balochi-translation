"""
Translation service — loads the model directly from Hugging Face Hub
using the transformers library and runs inference locally.

On first startup the model weights are downloaded from huggingface.co
and cached in ~/.cache/huggingface.  Subsequent restarts load from cache.
"""

import os
from typing import Literal

import torch
from huggingface_hub import login as hf_login
from transformers import MarianMTModel, MarianTokenizer

MODEL_ID = "shehzadkhalid04/bal-eng-latain-translation"

DIRECTION_TAG: dict[str, str] = {
    "en": ">>en<<",
    "bal": ">>bal<<",
}


class HuggingFaceTranslator:
    def __init__(self) -> None:
        self._model: MarianMTModel | None = None
        self._tokenizer: MarianTokenizer | None = None
        self._device = "cuda" if torch.cuda.is_available() else "cpu"
        self._load_error: str | None = None
        self._load_model()

    def _load_model(self) -> None:
        token = os.environ.get("HF_TOKEN") or None
        if token:
            try:
                hf_login(token=token, add_to_git_credential=False)
            except Exception:
                pass

        print(f"[translator] Loading model '{MODEL_ID}' on device '{self._device}'…")
        try:
            self._tokenizer = MarianTokenizer.from_pretrained(
                MODEL_ID, token=token
            )
            self._model = MarianMTModel.from_pretrained(
                MODEL_ID, token=token
            ).to(self._device)
            self._model.eval()
            print("[translator] Model loaded successfully.")
        except Exception as exc:
            self._load_error = str(exc)
            print(f"[translator] ERROR loading model: {exc}")

    def translate(self, text: str, direction: Literal["en", "bal"]) -> str:
        if self._load_error:
            raise RuntimeError(
                f"Model failed to load: {self._load_error}. "
                "Check HF_TOKEN is set in Replit Secrets."
            )
        if self._model is None or self._tokenizer is None:
            raise RuntimeError("Model is not loaded yet. Please try again in a moment.")

        if direction not in DIRECTION_TAG:
            raise ValueError(
                f"Invalid direction '{direction}'. Use 'en' or 'bal'."
            )

        tag = DIRECTION_TAG[direction]
        tagged_text = f"{tag}{text}"

        inputs = self._tokenizer(
            tagged_text,
            return_tensors="pt",
            truncation=True,
            max_length=512,
        ).to(self._device)

        with torch.no_grad():
            output_ids = self._model.generate(**inputs, max_new_tokens=256)

        return self._tokenizer.decode(output_ids[0], skip_special_tokens=True)


translator_service = HuggingFaceTranslator()
