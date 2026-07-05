#!/usr/bin/env python3
"""
Test the fine-tuned BAIR Balochi model.
Run this after training completes.
"""
import torch
from pathlib import Path
from transformers import AutoTokenizer, AutoModelForCausalLM
from peft import PeftModel

MODEL_NAME = "google/gemma-3-4b-it"
ADAPTER_PATH = Path(__file__).parent / "model_output" / "bair-balochi-lora"

print("=" * 60)
print("BAIR Balochi Model — Test Inference")
print("=" * 60)

# Load tokenizer
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

# Load base model
model = AutoModelForCausalLM.from_pretrained(
    MODEL_NAME,
    torch_dtype=torch.float16,
    device_map="auto",
)

# Load LoRA adapter
model = PeftModel.from_pretrained(model, str(ADAPTER_PATH))
model.eval()

GEMMA_TEMPLATE = """<start_of_turn>user
{instruction}
{input}<end_of_turn>
<start_of_turn>model
"""

def generate_response(instruction, input_text="", max_tokens=200):
    """Generate a response from the fine-tuned model."""
    prompt = GEMMA_TEMPLATE.format(instruction=instruction, input=input_text)
    
    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=max_tokens,
            temperature=0.7,
            do_sample=True,
            top_p=0.9,
            pad_token_id=tokenizer.eos_token_id,
        )
    
    response = tokenizer.decode(outputs[0], skip_special_tokens=True)
    # Extract just the model's response
    if "<start_of_turn>model" in response:
        response = response.split("<start_of_turn>model")[-1].strip()
    if "<end_of_turn>" in response:
        response = response.split("<end_of_turn>")[0].strip()
    
    return response

# Test questions
test_questions = [
    {"instruction": "Hello, how are you?", "input": ""},
    {"instruction": "What is your name?", "input": ""},
    {"instruction": "Tell me about Balochistan", "input": ""},
    {"instruction": "Write a short Balochi poem", "input": ""},
    {"instruction": "Translate to Balochi:", "input": "I love my language"},
]

print("\nRunning test questions...\n")
for i, q in enumerate(test_questions):
    print(f"--- Test {i+1} ---")
    print(f"Q: {q['instruction']} {q['input']}")
    response = generate_response(q["instruction"], q["input"])
    print(f"A: {response}\n")

print("✅ Testing complete!")
