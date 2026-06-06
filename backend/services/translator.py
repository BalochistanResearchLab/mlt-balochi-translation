import os

MODEL_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../balochi_translation"))

class BalochiTranslator:
    def __init__(self, model_path: str):
        self.model = None
        self.tokenizer = None
        self.device = "cpu"

        if not os.path.isdir(model_path):
            print(f"WARNING: Model directory not found at {model_path}. Translation will return a placeholder.")
            return

        # Only import heavy deps when the model is actually present
        try:
            import torch
            from transformers import MarianMTModel, MarianTokenizer, AutoConfig

            self.device = "cuda" if torch.cuda.is_available() else "cpu"
            print(f"Loading model from: {model_path} on device: {self.device}...")

            config = AutoConfig.from_pretrained(model_path, local_files_only=True)
            config.model_type = "marian"
            self.tokenizer = MarianTokenizer.from_pretrained(model_path, local_files_only=True)
            self.model = MarianMTModel.from_pretrained(model_path, config=config, local_files_only=True).to(self.device)
            self.model.eval()
            print("Model loaded successfully.")

            self._torch = torch
        except Exception as e:
            print(f"ERROR loading model: {e}")
            self.model = None
            self.tokenizer = None

    def translate(self, text: str, direction: str) -> str:
        if self.model is None or self.tokenizer is None:
            return "[Model not loaded] Translation unavailable. Please add the model files to backend/balochi_translation/"

        if direction == "en":
            tag = ">>en<<"
        elif direction == "bal":
            tag = ">>bal<<"
        else:
            raise ValueError("Invalid translation direction. Use 'en' or 'bal'.")

        inputs = self.tokenizer(tag + text, return_tensors="pt", truncation=True).to(self.device)
        with self._torch.no_grad():
            out = self.model.generate(**inputs, max_new_tokens=128)
        return self.tokenizer.decode(out[0], skip_special_tokens=True)


translator_service = BalochiTranslator(MODEL_PATH)
