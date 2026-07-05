"""
BAIR AI — Gemma 3n Enhanced Assistant
Uses Gemma 3n for intelligent English reasoning + MarianMT for Balochi translation.
"""

import os
import json
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

# Import your existing MarianMT translator
from services.translator import translator_service

router = APIRouter(prefix="/api", tags=["bair-ai"])

# ==========================================
# CHANGED TO GEMMA 3N (Highly efficient for CPU!)
# ==========================================
HF_MODEL_ID = os.getenv("BAIR_MODEL_ID", "google/mt5-small")

DATA_DIR = Path(__file__).parent.parent.parent / "data"

_model = None
_tokenizer = None
_load_error = None
_execution_device = "cpu"

def load_model():
    """Load the Hugging Face model and tokenizer safely."""
    global _model, _tokenizer, _load_error, _execution_device

    try:
        if torch.cuda.is_available():
            _execution_device = "cuda"
            torch_dtype = torch.bfloat16
        else:
            _execution_device = "cpu"
            torch_dtype = torch.float32

        print(f"[bair-ai] Loading model '{HF_MODEL_ID}' on '{_execution_device}'...")

        # trust_remote_code=True is often needed for newest models like Gemma 3n
        _tokenizer = AutoTokenizer.from_pretrained(HF_MODEL_ID)

        _model = AutoModelForCausalLM.from_pretrained(
            HF_MODEL_ID,
            torch_dtype=torch_dtype,
            device_map="auto",
            low_cpu_mem_usage=True, # Helps prevent RAM spikes on startup
        )

        print(f"[bair-ai] Model '{HF_MODEL_ID}' loaded successfully.")

    except Exception as e:
        _load_error = str(e)
        print(f"[bair-ai] ERROR loading model: {_load_error}")

# Run on startup
load_model()

def load_json(name):
    p = DATA_DIR / name
    if p.exists():
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    return {}

_phrases = load_json("balochi_phrases.json")
_sentences = load_json("balochi_sentences.json")

GREETING_PATTERNS = {
    "hello": ("دْرۆت", "Drót"),
    "hi": ("دْرۆت", "Drót"),
    "how are you": ("تَو چُون ئے؟ مَن وش آں۔", "Taw chón ay? Man wassh ent."),
    "what is your name": ("مَنَی نَام بی آر ائی اِنت۔", "Mani nám BAIR AI ent."),
    "who are you": ("مَن بی آر اے آئی آں۔ بَلُوچِستَان اے آئی رِسَرچ۔", "Man BAIR AI ent. Balochistán AI Research."),
    "thank": ("مِنَّتوار", "Mennatwár"),
}

def local_answer(message: str):
    msg = message.strip().lower()
    for pat, (ar, lat) in GREETING_PATTERNS.items():
        if pat in msg:
            return ar, lat

    if isinstance(_phrases, dict):
        if msg in _phrases:
            entry = _phrases[msg]
            return entry.get("arabic"), entry.get("latin")

    return None, None

class ChatRequest(BaseModel):
    message: str
    history: list[dict] | None = None

class ChatResponse(BaseModel):
    status: str
    response: str | None = None
    arabic: str | None = None
    latin: str | None = None
    source: str | None = None
    message: str | None = None

def build_prompt(request: ChatRequest):
    system_prompt = (
        "You are BAIR AI, a helpful assistant. "
        "Answer the user's question clearly and concisely in plain English. "
        "Keep the answer short (2-3 sentences) and simple."
    )
    
    raw_turns = [{"role": "system", "content": system_prompt}]
    
    if request.history:
        for msg in request.history[-6:]:
            role = str(msg.get("role", "")).strip().lower()
            text = msg.get("text", msg.get("content", ""))
            if role in ("assistant", "model"):
                raw_turns.append({"role": "assistant", "content": text})
            elif role == "user":
                raw_turns.append({"role": "user", "content": text})
                
    raw_turns.append({"role": "user", "content": request.message})
    
    prompt = _tokenizer.apply_chat_template(raw_turns, tokenize=False, add_generation_prompt=True)
    return prompt

def generate(prompt: str):
    inputs = _tokenizer(prompt, return_tensors="pt").to(_execution_device)
    
    # Standard generation config
    with torch.no_grad():
        outputs = _model.generate(
            **inputs,
            max_new_tokens=256,
            do_sample=True,
            temperature=0.7,
            top_p=0.9,
            pad_token_id=_tokenizer.eos_token_id,
        )
        
    input_length = inputs.input_ids.shape[1]
    generated_tokens = outputs[0][input_length:]
    return _tokenizer.decode(generated_tokens, skip_special_tokens=True).strip()

@router.post("/bair-chat", response_model=ChatResponse)
def bair_chat(request: ChatRequest):
    # TIER 1: Local corpus (Instant)
    ar, lat = local_answer(request.message)
    if ar or lat:
        combined = f"{ar}\n\n{lat}" if ar and lat else (ar or lat)
        return ChatResponse(status="success", response=combined, source="corpus")

    # TIER 2: LLM + Translation Bridge
    if _load_error:
        return ChatResponse(status="error", message=f"Model failed to load: {_load_error}")
        
    if not _model or not _tokenizer:
        return ChatResponse(status="error", message="Model is not available.")

    try:
        # STEP 1: Translate user's Balochi input into English first (if needed)
        # If the user typed in Balochi, translator converts it to English for the LLM.
        english_input = translator_service.translate(request.message, direction="en")
        
        # STEP 2: Pass the English to the Gemma 3n LLM
        request.message = english_input
        prompt = build_prompt(request)
        english_answer = generate(prompt)

        if not english_answer:
            return ChatResponse(status="error", message="Empty response from model.")

        # STEP 3: Translate the LLM's English answer back into Balochi Latin script
        latin_text = translator_service.translate(english_answer, direction="bal")

        if not latin_text or not latin_text.strip():
             # Fallback to English if translation fails
            return ChatResponse(status="success", response=english_answer, source="local_hf_english_fallback")

        return ChatResponse(status="success", response=latin_text, source="local_hf_translated")

    except Exception as e:
        return ChatResponse(status="error", message=f"Internal Error: {str(e)[:200]}")

@router.get("/model-status")
async def model_status():
    return {
        "model_id": HF_MODEL_ID,
        "loaded": _model is not None,
        "error": _load_error,
        "device": _execution_device,
    }