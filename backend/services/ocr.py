"""
OCR service — downloads the PaliGemma-Balochi-OCR model and runs inference locally.
"""

import json
import os
import traceback
from pathlib import Path

import torch
from dotenv import load_dotenv
from huggingface_hub import login, snapshot_download
from transformers import AutoProcessor, PaliGemmaForConditionalGeneration
from peft import PeftModel # Import PeftModel

# Load .env first
load_dotenv()

# Get token
HF_TOKEN = os.getenv("HF_TOKEN")

if not HF_TOKEN:
    # Fallback to huggingface-cli cached token
    from huggingface_hub.utils import HF_TOKEN_PATH
    if os.path.exists(HF_TOKEN_PATH):
        with open(HF_TOKEN_PATH, "r") as f:
            HF_TOKEN = f.read().strip()

if not HF_TOKEN:
    raise ValueError(
        "HF_TOKEN not found. Set it in .env or run `huggingface-cli login`."
    )

print(f"[ocr] Logging in to Hugging Face...")
login(token=HF_TOKEN)

OCR_MODEL_ID = "shehzadkhalid04/paligemma-balochi-ocr"
BASE_PALIGEMMA_ID = "google/paligemma-3b-pt-224"

class HuggingFaceOCR:
    def __init__(self) -> None:
        self._model = None
        self._processor = None
        self._device = "cuda" if torch.cuda.is_available() else "cpu"
        self._load_error: str | None = None
        self._load_model()

    def _load_model(self) -> None:
        print(f"[ocr] Downloading model '{OCR_MODEL_ID}' on device '{self._device}'...")
        try:
            # Download the whole repo (works for full or LoRA)
            local_dir = snapshot_download(repo_id=OCR_MODEL_ID)
            local_path = Path(local_dir)
            print(f"[ocr] Local model dir: {local_dir}")

            dtype = torch.bfloat16 if self._device == "cuda" else torch.float32

            # Check if this is a LoRA adapter
            adapter_config_path = local_path / "adapter_config.json"

            if adapter_config_path.exists():
                print("[ocr] Detected LoRA adapter; loading base model + adapter...")
                with open(adapter_config_path) as f:
                    adapter_config = json.load(f)
                base_model_id = adapter_config.get("base_model_name_or_path", BASE_PALIGEMMA_ID)

                # Load processor from base model (your repo is missing processor files)
                self._processor = AutoProcessor.from_pretrained(base_model_id)
                
                # Load base model using PaliGemmaForConditionalGeneration
                base_model = PaliGemmaForConditionalGeneration.from_pretrained(
                    base_model_id,
                    torch_dtype=dtype,
                    device_map="auto" if self._device == "cuda" else None,
                )
                if self._device == "cpu":
                    base_model = base_model.to(self._device)

                # Load PeftModel
                self._model = PeftModel.from_pretrained(base_model, str(local_path))
                self._model.eval()

            else:
                print("[ocr] Loading full fine-tuned model...")
                try:
                    self._processor = AutoProcessor.from_pretrained(str(local_path))
                except Exception:
                    print("[ocr] Processor not in repo; falling back to base model...")
                    self._processor = AutoProcessor.from_pretrained(BASE_PALIGEMMA_ID)

                self._model = PaliGemmaForConditionalGeneration.from_pretrained(
                    str(local_path),
                    torch_dtype=dtype,
                    device_map="auto" if self._device == "cuda" else None,
                )
                if self._device == "cpu":
                    self._model = self._model.to(self._device)
                self._model.eval()

            print("[ocr] OCR Model loaded successfully ✓")

        except Exception as exc:
            self._load_error = str(exc)
            print(f"[ocr] ERROR loading model: {exc}")
            traceback.print_exc()

    def recognize_text(self, image) -> str:
        if self._load_error:
            raise RuntimeError(f"OCR Model failed to load: {self._load_error}")

        if self._model is None or self._processor is None:
            raise RuntimeError("OCR Model is not loaded yet.")

        # PaliGemma needs the prompt to know it should do OCR
        prompt = "<image>ocr"
        inputs = self._processor(
            text=prompt,
            images=image,
            return_tensors="pt",
        ).to(self._device)

        with torch.no_grad():
            generated_ids = self._model.generate(
                **inputs,
                max_new_tokens=150,
                do_sample=False,
            )

        # Strip the prompt from the output
        input_len = inputs["input_ids"].shape[-1]
        text = self._processor.decode(generated_ids[0][input_len:], skip_special_tokens=True)

        if not text or not text.strip():
            raise RuntimeError("OCR Model returned empty output.")

        return text


ocr_service = HuggingFaceOCR()