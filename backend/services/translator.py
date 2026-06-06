import os
import torch
from transformers import MarianMTModel, MarianTokenizer, AutoConfig

class BalochiTranslator:
    def __init__(self, model_path: str):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        
        print(f"Attempting to load model from absolute path: {model_path}") # Debug print

        # Load config and force the architecture to marian
        config = AutoConfig.from_pretrained(model_path, local_files_only=True) # Added local_files_only=True
        config.model_type = "marian"
        
        print(f"Loading model from: {model_path} on device: {self.device}...")
        self.tokenizer = MarianTokenizer.from_pretrained(model_path, local_files_only=True) # Added local_files_only=True
        self.model = MarianMTModel.from_pretrained(model_path, config=config, local_files_only=True).to(self.device) # Added local_files_only=True
        self.model.eval() # Set to evaluation mode
        print("Model loaded successfully.")

    def translate(self, text: str, direction: str) -> str:
        # Determine the target language tag based on direction
        # Assuming 'en' means translate TO English, 'bal' means translate TO Balochi
        # MarianMT models typically use '>>lang<<' tags
        if direction == "en":
            tag = ">>en<<" # Translate to English
        elif direction == "bal":
            tag = ">>bal<<" # Translate to Balochi
        else:
            raise ValueError("Invalid translation direction. Use 'en' or 'bal'.")

        inputs = self.tokenizer(tag + text, return_tensors="pt", truncation=True).to(self.device)
        
        with torch.no_grad():
            out = self.model.generate(**inputs, max_new_tokens=128)
        return self.tokenizer.decode(out[0], skip_special_tokens=True)

# Instantiate the translator service once when the server starts
# Corrected path: Go up one level from services/ to backend/, then into balochi_translator/checkpoint-3555
translator_service = BalochiTranslator(os.path.abspath(os.path.join(os.path.dirname(__file__), "../../balochi_translation")))