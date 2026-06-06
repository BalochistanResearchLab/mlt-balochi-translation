"""
Translation service using the Hugging Face Inference API.

Setup:
  - Add your HF_TOKEN to Replit Secrets (sidebar → Secrets tab).
  - The token must have at least 'read' access on the model
    shehzadkhalid04/bal-eng-latain-translation.
"""

import os
import requests
from typing import Literal

HF_API_URL = (
    "https://api-inference.huggingface.co/models/"
    "shehzadkhalid04/bal-eng-latain-translation"
)

DIRECTION_TAG: dict[str, str] = {
    "en": ">>en<<",   # Balochi → English
    "bal": ">>bal<<", # English → Balochi
}


def _get_headers() -> dict[str, str]:
    """Build authorisation headers from the HF_TOKEN secret."""
    token = os.environ.get("HF_TOKEN", "")
    if not token:
        raise EnvironmentError(
            "HF_TOKEN is not set. Add it to Replit Secrets so the "
            "translation service can reach the Hugging Face API."
        )
    return {"Authorization": f"Bearer {token}"}


class HuggingFaceTranslator:
    """
    Wraps the Hugging Face Inference API for the Balochi ↔ English model.

    Direction values:
      "en"  — translate *into* English  (Balochi → English)
      "bal" — translate *into* Balochi  (English → Balochi)
    """

    def translate(self, text: str, direction: Literal["en", "bal"]) -> str:
        if direction not in DIRECTION_TAG:
            raise ValueError(
                f"Invalid direction '{direction}'. Use 'en' (→ English) "
                "or 'bal' (→ Balochi)."
            )

        tag = DIRECTION_TAG[direction]
        payload = {"inputs": f"{tag}{text}"}

        try:
            response = requests.post(
                HF_API_URL,
                headers=_get_headers(),
                json=payload,
                timeout=30,
            )
            response.raise_for_status()
        except requests.exceptions.Timeout:
            raise RuntimeError(
                "The Hugging Face API timed out. Please try again."
            )
        except requests.exceptions.HTTPError as exc:
            status = exc.response.status_code if exc.response else "unknown"
            raise RuntimeError(
                f"Hugging Face API returned HTTP {status}. "
                "Check that HF_TOKEN is valid and the model is accessible."
            )
        except requests.exceptions.RequestException as exc:
            raise RuntimeError(f"Network error contacting Hugging Face: {exc}")

        data = response.json()

        # The Inference API returns a list of dicts: [{"translation_text": "..."}]
        if isinstance(data, list) and data and "translation_text" in data[0]:
            return data[0]["translation_text"]

        # Some model configs return {"generated_text": "..."}
        if isinstance(data, dict) and "generated_text" in data:
            return data["generated_text"]

        # Model still loading — Hugging Face returns {"error": "...", "estimated_time": N}
        if isinstance(data, dict) and "error" in data:
            raise RuntimeError(
                f"Model not ready: {data['error']}. "
                "Wait a moment and try again."
            )

        raise RuntimeError(
            f"Unexpected response format from Hugging Face API: {data}"
        )


# Singleton — imported by main.py and the translate endpoint
translator_service = HuggingFaceTranslator()
