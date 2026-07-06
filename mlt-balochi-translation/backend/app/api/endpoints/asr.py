"""
BAIR ASR — Balochi Arabic-script Speech-to-Text.

Base model:
    openai/whisper-medium

LoRA adapter:
    shehzadkhalid04/balochi-whisper-medium-arab-lora

Important:
    Balochi is not a built-in Whisper language token.
    Do not force English or any other language token.
"""

import os
import shutil
import tempfile
from pathlib import Path
from typing import Optional

import librosa
import torch
from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel
from transformers import WhisperForConditionalGeneration, WhisperProcessor
from peft import PeftModel


HF_TOKEN = os.getenv("HF_TOKEN")

router = APIRouter(prefix="/api", tags=["asr"])


# =========================
# CONFIGURATION
# =========================

BASE_MODEL_ID = "openai/whisper-medium"
ADAPTER_MODEL_ID = "shehzadkhalid04/balochi-whisper-medium"
PROCESSOR_SUBFOLDER = "processor"

MAX_FILE_SIZE_MB = 25
MAX_AUDIO_SECONDS = 30.0
MAX_NEW_TOKENS = 224

_device = "cuda" if torch.cuda.is_available() else "cpu"
_torch_dtype = torch.float16 if _device == "cuda" else torch.float32

_asr_model: Optional[PeftModel] = None
_asr_processor: Optional[WhisperProcessor] = None
_load_error: Optional[str] = None


def _patch_peft_torchao_check() -> None:
    """
    Some environments have an incompatible torchao package.
    We are not using torchao, so force PEFT to skip torchao dispatch.
    """
    try:
        import peft.import_utils as peft_import_utils

        peft_import_utils.is_torchao_available = lambda: False
    except Exception:
        pass

    try:
        import peft.tuners.lora.torchao as peft_lora_torchao

        peft_lora_torchao.is_torchao_available = lambda: False
    except Exception:
        pass


def load_asr_model() -> None:
    """
    Load Whisper Medium base model + Balochi LoRA adapter.
    """
    global _asr_model, _asr_processor, _load_error

    try:
        _patch_peft_torchao_check()

        print(f"[asr] Device: {_device}")
        print(f"[asr] Loading processor from {ADAPTER_MODEL_ID}/{PROCESSOR_SUBFOLDER}...")

        _asr_processor = WhisperProcessor.from_pretrained(
            ADAPTER_MODEL_ID,
            subfolder=PROCESSOR_SUBFOLDER,
            token=HF_TOKEN,
        )

        print(f"[asr] Loading base model: {BASE_MODEL_ID}...")

        base_model = WhisperForConditionalGeneration.from_pretrained(
            BASE_MODEL_ID,
            torch_dtype=_torch_dtype,
            low_cpu_mem_usage=True,
            use_safetensors=True,
            token=HF_TOKEN,
        )

        base_model.to(_device)

        print(f"[asr] Loading LoRA adapter: {ADAPTER_MODEL_ID}...")

        _asr_model = PeftModel.from_pretrained(
            base_model,
            ADAPTER_MODEL_ID,
            token=HF_TOKEN,
        )

        _asr_model.to(_device)
        _asr_model.eval()

        # Balochi is not a built-in Whisper language token.
        # Do not force English or any other language/task token.
        _asr_model.config.forced_decoder_ids = None
        _asr_model.config.suppress_tokens = []

        _asr_model.generation_config.forced_decoder_ids = None
        _asr_model.generation_config.suppress_tokens = []
        _asr_model.generation_config.pad_token_id = _asr_processor.tokenizer.pad_token_id

        if hasattr(_asr_model.generation_config, "language"):
            _asr_model.generation_config.language = None

        if hasattr(_asr_model.generation_config, "task"):
            _asr_model.generation_config.task = None

        # Reduce hallucination on short/noisy audio.
        _asr_model.generation_config.condition_on_previous_text = False
        _asr_model.generation_config.return_dict_in_generate = False
        _asr_model.generation_config.output_scores = False
        _asr_model.generation_config.output_logits = False

        _load_error = None

        print("[asr] ASR model loaded successfully.")

    except Exception as e:
        _load_error = str(e)
        _asr_model = None
        _asr_processor = None
        print(f"[asr] ERROR loading model: {_load_error}")


# Load once when module is imported.
load_asr_model()


class AsrResult(BaseModel):
    status: str
    text: Optional[str] = None
    language: str = "balochi"
    script: str = "arabic"
    message: Optional[str] = None


def _load_audio_16k(path: Path) -> torch.Tensor:
    """
    Load audio as 16kHz mono float32 numpy array.
    Limits to MAX_AUDIO_SECONDS to match Whisper's 30-second window.
    """
    try:
        audio_data, _ = librosa.load(
            str(path),
            sr=16000,
            mono=True,
            duration=MAX_AUDIO_SECONDS,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid audio file: {str(e)}")

    if audio_data is None or len(audio_data) == 0:
        raise HTTPException(status_code=400, detail="Invalid or empty audio file.")

    return audio_data


@router.post("/asr", response_model=AsrResult)
async def transcribe_audio(file: UploadFile = File(...)) -> AsrResult:
    """
    Transcribe uploaded Balochi audio into Balochi Arabic script.
    """
    if _load_error:
        raise HTTPException(
            status_code=503,
            detail=f"Model failed to load: {_load_error}",
        )

    if _asr_model is None or _asr_processor is None:
        raise HTTPException(
            status_code=503,
            detail="Model is still loading or unavailable.",
        )

    contents = await file.read()

    max_bytes = MAX_FILE_SIZE_MB * 1024 * 1024
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Audio file too large. Max {MAX_FILE_SIZE_MB}MB.",
        )

    temp_dir = tempfile.mkdtemp()
    safe_name = file.filename or "upload.wav"
    temp_path = Path(temp_dir) / f"audio_{safe_name}"

    try:
        with open(temp_path, "wb") as f:
            f.write(contents)

        audio_data = _load_audio_16k(temp_path)

        inputs = _asr_processor(
            audio_data,
            sampling_rate=16000,
            return_tensors="pt",
            return_attention_mask=True,
        )

        input_features = inputs.input_features.to(
            device=_device,
            dtype=_torch_dtype,
        )

        attention_mask = None
        if "attention_mask" in inputs:
            attention_mask = inputs.attention_mask.to(_device)

        with torch.no_grad():
            predicted_ids = _asr_model.generate(
                input_features=input_features,
                attention_mask=attention_mask,
                max_new_tokens=MAX_NEW_TOKENS,
                num_beams=1,
            )

        text = _asr_processor.batch_decode(
            predicted_ids.cpu(),
            skip_special_tokens=True,
        )[0].strip()

        return AsrResult(
            status="success",
            text=text,
            message="Transcription successful.",
        )

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Processing error: {str(e)}",
        )

    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


@router.get("/asr-status")
async def asr_status():
    return {
        "model_loaded": _asr_model is not None,
        "error": _load_error,
        "device": _device,
        "base_model": BASE_MODEL_ID,
        "adapter_model": ADAPTER_MODEL_ID,
        "language": "balochi",
        "script": "arabic",
    }


@router.post("/asr-reload")
async def reload_asr_model():
    """
    Optional endpoint to reload model without restarting backend.
    Remove this in production if you do not want public reload access.
    """
    load_asr_model()

    return {
        "model_loaded": _asr_model is not None,
        "error": _load_error,
    }