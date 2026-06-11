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

MODELS_CONFIG = {
    "bal": {
        "repo_id": "shehzadkhalid04/en-bal-latin-v2",
        "subfolder": "",
        "tag": ">>bal<<"  # English → Balochi
    },
    "en": {
        "repo_id": "shehzadkhalid04/balochi-english",
        "subfolder": "balochi-latini-english",
        "tag": ">>en<<"  # Balochi → English
    }
}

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


class HuggingFaceTranslator:
    def __init__(self) -> None:
        self._models: dict[str, MarianMTModel] = {}
        self._tokenizers: dict[str, MarianTokenizer] = {}
        self._device = "cuda" if torch.cuda.is_available() else "cpu"
        self._load_errors: dict[str, str] = {}
        self._load_all_models()

    def _load_all_models(self) -> None:
        for direction, config in MODELS_CONFIG.items():
            self._load_model(direction, config["repo_id"], config["subfolder"])

    def _load_model(self, direction: str, repo_id: str, subfolder: str) -> None:
        print(f"[translator] Loading model '{repo_id}/{subfolder}' for direction '{direction}' on device '{self._device}'…")
        try:
            local_dir: Path | None = None
            for filename in REPO_FILES:
                path_in_repo = f"{subfolder}/{filename}" if subfolder else filename
                try:
                    local_path = hf_hub_download(
                        repo_id=repo_id,
                        filename=path_in_repo,
                    )
                    if local_dir is None:
                        local_dir = Path(local_path).parent
                    print(f"[translator]   ✓ {filename}")
                except Exception as e:
                    # Some models might not have all files (e.g. special_tokens_map.json)
                    print(f"[translator]   skip {filename} (not found or error: {e})")
                    continue

            print(f"[translator] Local model dir for {direction}: {local_dir}")

            self._tokenizers[direction] = MarianTokenizer.from_pretrained(str(local_dir))
            print(f"[translator] Tokenizer for {direction} loaded OK")

            self._models[direction] = MarianMTModel.from_pretrained(str(local_dir)).to(self._device)
            
            # Fix for models that have shared weights but tie_word_embeddings=False in config
            # (Specifically shehzadkhalid04/balochi-english)
            if hasattr(self._models[direction], "model") and hasattr(self._models[direction].model, "shared"):
                shared_weight = self._models[direction].model.shared.weight
                if self._models[direction].model.encoder.embed_tokens.weight is not shared_weight:
                    self._models[direction].model.encoder.embed_tokens.weight = shared_weight
                if self._models[direction].model.decoder.embed_tokens.weight is not shared_weight:
                    self._models[direction].model.decoder.embed_tokens.weight = shared_weight
                if hasattr(self._models[direction], "lm_head") and self._models[direction].lm_head.weight is not shared_weight:
                    self._models[direction].lm_head.weight = shared_weight

            self._models[direction].eval()
            print(f"[translator] Model for {direction} loaded successfully ✓")

        except Exception as exc:
            self._load_errors[direction] = str(exc)
            print(f"[translator] ERROR loading model for {direction}: {exc}")
            traceback.print_exc()

    def translate(self, text: str, direction: Literal["en", "bal"]) -> str:
        """
        Translates text based on the direction:
        - 'en': Balochi (Latin) → English
        - 'bal': English → Balochi (Latin)
        """
        if direction not in MODELS_CONFIG:
            raise ValueError(
                f"Invalid direction '{direction}'. Use 'en' (Balochi→English) or 'bal' (English→Balochi)."
            )

        if direction in self._load_errors:
            raise RuntimeError(f"Model for '{direction}' failed to load: {self._load_errors[direction]}")
        
        model = self._models.get(direction)
        tokenizer = self._tokenizers.get(direction)

        if model is None or tokenizer is None:
            raise RuntimeError(f"Model for '{direction}' is not loaded yet. Please try again in a moment.")
        
        tagged_text = f"{MODELS_CONFIG[direction]['tag']}{text}"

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
                repetition_penalty=1.2,
                no_repeat_ngram_size=3,
                num_beams=4,
                early_stopping=True
            )

        result = tokenizer.decode(output_ids[0], skip_special_tokens=True)

        if not result or not result.strip():
            raise RuntimeError(
                f"Model returned empty output for: {text!r}. "
                "This direction may not be supported by the model."
            )

        return result


translator_service = HuggingFaceTranslator()