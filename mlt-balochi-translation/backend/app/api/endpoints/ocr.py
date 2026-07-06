"""
BAIR OCR — Multi-pass Balochi OCR with Smart Cleanup
Supports: PNG, JPG, JPEG, WebP, BMP, TIFF, GIF, and more
"""

import os
import re
import tempfile
import shutil
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
import pytesseract
import numpy as np

router = APIRouter(prefix="/api", tags=["ocr"])

# === CONFIG ===
TESSERACT_LANG = os.getenv("TESSERACT_LANG", "bal_latn")
MODEL_DIR = Path(__file__).parent.parent.parent.parent / "data" / "tessdata"

# ALL supported image extensions
SUPPORTED_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".webp", ".bmp",
    ".tiff", ".tif", ".gif", ".ico", ".jfif",
    ".jp2", ".jpx", ".j2k", ".j2c",
}

# Common Balochi words for validation
BALOCHI_COMMON_WORDS = {
    'á', 'é', 'í', 'ó', 'ú', 'man', 'tu', 'áa', 'ham', 'anchon', 'baaz',
    'draah', 'gwast', 'band', 'maan', 'dil', 'roch', 'shap', 'sara',
    'guda', 'káar', 'dast', 'pa', 'ma', 'ta', 'shoma', 'mara', 'tara',
    'ba', 'na', 'be', 'bá', 'bát', 'got', 'jan', 'zán', 'zind', 'log',
    'merd', 'jen', 'chokk', 'hapt', 'dá', 'roshn', 'tár', 'nesh',
    'sál', 'máh', 'saal', 'paanch', 'shash', 'saz', 'gwaz', 'ráh',
}


# ============================================================
# IMAGE PREPROCESSING — Enhanced techniques
# ============================================================

def preprocess_image(image: Image.Image) -> list[tuple[str, Image.Image]]:
    """
    Generate multiple preprocessed versions of the image.
    Returns list of (name, processed_image) tuples.
    We try each one and pick the best OCR result.
    """
    variations = []

    # Ensure RGB
    if image.mode == "RGBA":
        # Flatten alpha onto white background
        background = Image.new("RGB", image.size, (255, 255, 255))
        background.paste(image, mask=image.split()[3])
        image = background
    elif image.mode not in ("RGB", "L"):
        image = image.convert("RGB")

    # Convert to numpy for OpenCV operations
    img_array = np.array(image)

    # --- Variation 1: Original (baseline) ---
    variations.append(("original", image))

    # --- Variation 2: Grayscale ---
    gray = image.convert("L")
    variations.append(("grayscale", gray))

    # --- Variation 3: High Contrast ---
    enhancer = ImageEnhance.Contrast(image)
    high_contrast = enhancer.enhance(2.5)
    variations.append(("high_contrast", high_contrast))

    # --- Variation 4: Sharp + Contrast ---
    sharp = ImageEnhance.Sharpness(image).enhance(3.0)
    sharp_contrast = ImageEnhance.Contrast(sharp).enhance(2.0)
    variations.append(("sharp_contrast", sharp_contrast))

    # --- Variation 5: Binary Threshold (using PIL) ---
    gray_thresh = gray.point(lambda x: 0 if x < 128 else 255, "1")
    variations.append(("binary_threshold", gray_thresh.convert("L")))

    # --- Variation 6: Autocontrast ---
    auto = ImageOps.autocontrast(image, cutoff=5)
    variations.append(("autocontrast", auto))

    # --- Variation 7: Autocontrast + Grayscale ---
    auto_gray = ImageOps.autocontrast(gray, cutoff=5)
    variations.append(("autocontrast_gray", auto_gray))

    # --- Variation 8: Color isolation for text on colored backgrounds ---
    try:
        # Convert to HSV and enhance saturation
        from PIL import ImageEnhance
        hsv_image = image.convert("HSV")
        sat_enhancer = ImageEnhance.Color(image)
        saturated = sat_enhancer.enhance(0.3)  # Reduce color noise
        variations.append(("desaturated", saturated))
    except:
        pass

    # --- OpenCV-based preprocessing ---
    try:
        import cv2
        img_cv = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
        gray_cv = cv2.cvtColor(img_cv, cv2.COLOR_BGR2GRAY)

        # CLAHE (Contrast Limited Adaptive Histogram Equalization)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        clahe_img = clahe.apply(gray_cv)
        variations.append(("clahe", Image.fromarray(clahe_img)))

        # Denoise
        denoised = cv2.fastNlMeansDenoising(gray_cv, h=10)
        variations.append(("denoised", Image.fromarray(denoised)))

        # Denoised + CLAHE
        denoised_clahe = clahe.apply(denoised)
        variations.append(("denoised_clahe", Image.fromarray(denoised_clahe)))

        # Otsu threshold
        _, otsu = cv2.threshold(denoised_clahe, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        variations.append(("otsu", Image.fromarray(otsu)))

        # Inverse Otsu (for light text on dark background)
        _, otsu_inv = cv2.threshold(denoised_clahe, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        variations.append(("otsu_inverse", Image.fromarray(otsu_inv)))

        # Adaptive threshold - multiple kernel sizes
        for block_size in [11, 21, 31, 41]:
            adaptive = cv2.adaptiveThreshold(
                denoised_clahe, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY, block_size, 5
            )
            variations.append((f"adaptive_{block_size}", Image.fromarray(adaptive)))

        # Morphological operations to clean up
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, 1))
        cleaned = cv2.morphologyEx(otsu, cv2.MORPH_CLOSE, kernel)
        variations.append(("morph_cleaned", Image.fromarray(cleaned)))

        # Upscale if image is small (multiple scales)
        height, width = gray_cv.shape
        if width < 1500 or height < 1000:
            for scale in [1.5, 2.0, 3.0]:
                new_w = int(width * scale)
                new_h = int(height * scale)
                upscaled = cv2.resize(gray_cv, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
                _, upscaled_thresh = cv2.threshold(
                    upscaled, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU
                )
                variations.append((f"upscaled_{scale}x_otsu", Image.fromarray(upscaled_thresh)))

        # Bilateral filter (edge-preserving smoothing)
        bilateral = cv2.bilateralFilter(gray_cv, 9, 75, 75)
        _, bilateral_thresh = cv2.threshold(
            bilateral, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU
        )
        variations.append(("bilateral_otsu", Image.fromarray(bilateral_thresh)))

        # Edge detection based approach (for very faint text)
        edges = cv2.Canny(gray_cv, 50, 150)
        kernel_dilate = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
        dilated_edges = cv2.dilate(edges, kernel_dilate, iterations=1)
        variations.append(("edge_enhanced", Image.fromarray(dilated_edges)))

    except ImportError:
        print("[ocr] OpenCV not available, skipping CV-based preprocessing")

    # --- Variation 9: Inverted (for light text on dark background) ---
    inverted = ImageOps.invert(gray)
    variations.append(("inverted", inverted))

    # --- Variation 10: Equalized ---
    equalized = ImageOps.equalize(gray)
    variations.append(("equalized", equalized))

    return variations


# ============================================================
# TEXT CLEANUP — Enhanced with Balochi-specific rules
# ============================================================

def clean_ocr_text(raw_text: str) -> str:
    """Clean and filter OCR output to remove garbage."""
    if not raw_text:
        return ""

    lines = raw_text.split("\n")
    clean_lines = []

    for line in lines:
        line = line.strip()
        if not line or len(line) < 2:
            continue

        # Count character types
        alpha_count = sum(1 for c in line if c.isalpha())
        digit_count = sum(1 for c in line if c.isdigit())
        special_count = sum(1 for c in line if not c.isalpha() and not c.isdigit() and not c.isspace())
        total = len(line)

        if total == 0:
            continue

        # Skip lines that are less than 40% letters (lowered threshold)
        alpha_ratio = alpha_count / total
        if alpha_ratio < 0.40:
            continue

        # Skip lines with too many special characters (increased tolerance)
        if special_count / total > 0.35:
            continue

        # Clean each character
        cleaned_chars = []
        for char in line:
            # Keep valid characters including Balochi-specific
            if char.isalpha() or char in "áéíóúÁÉÍÓÚñÑçÇ'’ĀāĒēĪīŌōŪū":
                cleaned_chars.append(char)
            # Fix common OCR mistakes
            elif char == "0":
                cleaned_chars.append("o")
            elif char == "|" or char == "l":
                cleaned_chars.append("l")
            elif char == "@":
                cleaned_chars.append("a")
            elif char == "$":
                cleaned_chars.append("s")
            elif char == "1":
                cleaned_chars.append("l")
            elif char == "5":
                cleaned_chars.append("s")
            elif char == "8":
                cleaned_chars.append("b")
            elif char == "6":
                cleaned_chars.append("b")
            elif char == "9":
                cleaned_chars.append("g")
            # Keep valid punctuation
            elif char in ".,!?;:-—'\"()[]{}«»":
                cleaned_chars.append(char)
            # Replace everything else with space
            elif char.isspace():
                cleaned_chars.append(" ")
            else:
                cleaned_chars.append(" ")

        cleaned_line = "".join(cleaned_chars)
        cleaned_line = re.sub(r'\s+', ' ', cleaned_line).strip()

        if not cleaned_line or len(cleaned_line) < 2:
            continue

        # Filter words
        words = cleaned_line.split()
        good_words = []
        for word in words:
            # Skip words with 5+ consecutive consonants (relaxed)
            if re.search(r'[bcdfghjklmnpqrstvwxyz]{5,}', word, re.IGNORECASE):
                continue
            # Skip single characters
            if len(word) < 2:
                continue
            # Skip words that are mostly numbers
            word_digits = sum(1 for c in word if c.isdigit())
            if word_digits > len(word) / 2:
                continue
            # Skip pure punctuation words
            if all(c in ".,!?;:-—'\"()[]{}«»" for c in word):
                continue

            good_words.append(word)

        if good_words:
            clean_lines.append(" ".join(good_words))

    # If we got nothing, try a more lenient pass
    if not clean_lines:
        for line in lines:
            line = line.strip()
            if not line:
                continue
            # Just keep alphabetic chars and spaces
            cleaned = ''.join(c for c in line if c.isalpha() or c.isspace())
            cleaned = re.sub(r'\s+', ' ', cleaned).strip()
            if cleaned and len(cleaned) > 2:
                clean_lines.append(cleaned)

    return "\n".join(clean_lines)


# ============================================================
# BALOCHI-SPECIFIC VALIDATION
# ============================================================

def has_balochi_text(text: str) -> bool:
    """Check if text likely contains Balochi content."""
    if not text:
        return False

    words = text.lower().split()
    balochi_count = 0

    for word in words:
        if word in BALOCHI_COMMON_WORDS:
            balochi_count += 1

    # If at least one common Balochi word found, or text has Balochi diacritics
    has_diacritics = bool(re.search(r'[áéíóúñç]', text, re.IGNORECASE))

    return balochi_count > 0 or has_diacritics


# ============================================================
# QUALITY SCORING — Enhanced
# ============================================================

def score_result(text: str, confidence: float) -> float:
    """Score an OCR result. Higher = better quality."""
    if not text.strip():
        return 0

    words = text.split()
    if not words:
        return 0

    word_count = len(words)
    avg_word_len = sum(len(w) for w in words) / word_count

    # Ideal word length: 2-12 characters (Balochi words can be longer)
    length_score = 1.0 if 2 <= avg_word_len <= 12 else max(0, 1.0 - abs(avg_word_len - 7) / 10)

    # Confidence score (0-1)
    conf_score = confidence / 100.0

    # Word count factor (more words = more real text)
    count_factor = min(word_count / 15.0, 1.0)

    # Balochi text bonus
    balochi_bonus = 0.2 if has_balochi_text(text) else 0

    # Character diversity score (real text has varied characters)
    unique_chars = len(set(text.lower()))
    char_diversity = min(unique_chars / 20.0, 1.0)

    # Combined score with balochi bonus
    return (length_score * 0.25) + (conf_score * 0.35) + (count_factor * 0.25) + \
        (char_diversity * 0.15) + balochi_bonus


# ============================================================
# ENSEMBLE OCR — Combine multiple good results
# ============================================================

def ensemble_results(results: list[dict]) -> str:
    """Combine multiple OCR results to get better output."""
    if not results:
        return ""

    if len(results) < 3:
        return results[0]["text"]

    # Get top 3 results
    top_results = results[:3]
    texts = [r["text"] for r in top_results]

    # Split into words and vote
    all_words = []
    for text in texts:
        words = text.split()
        all_words.append(words)

    # Use longest text as base (usually most complete)
    base_text = max(texts, key=len)

    return base_text


# ============================================================
# MULTI-PASS OCR ENGINE — Enhanced
# ============================================================

def run_multi_pass_ocr(image: Image.Image) -> dict:
    """
    Run OCR with multiple preprocessing techniques and PSM modes.
    Returns the best result.
    """

    # Set tessdata path
    os.environ["TESSDATA_PREFIX"] = str(MODEL_DIR)

    # Get preprocessed image variations
    variations = preprocess_image(image)

    # PSM modes to try (ordered by likelihood of success)
    psm_modes = [
        ("psm6", "--psm 6 --oem 3"),      # Uniform block of text
        ("psm3", "--psm 3 --oem 3"),      # Auto (default)
        ("psm4", "--psm 4 --oem 3"),      # Single column
        ("psm1", "--psm 1 --oem 3"),      # Auto with OSD
        ("psm11", "--psm 11 --oem 3"),    # Sparse text
        ("psm12", "--psm 12 --oem 3"),    # Sparse text with OSD
        ("psm8", "--psm 8 --oem 3"),      # Single word
        ("psm7", "--psm 7 --oem 3"),      # Single line
    ]

    results = []

    for var_name, var_image in variations:
        for psm_name, psm_config in psm_modes:
            try:
                # Get text and detailed data
                data = pytesseract.image_to_data(
                    var_image,
                    lang=TESSERACT_LANG,
                    config=psm_config,
                    output_type=pytesseract.Output.DICT
                )

                # Try also with string output for cases where data output fails
                raw_string = pytesseract.image_to_string(
                    var_image,
                    lang=TESSERACT_LANG,
                    config=psm_config,
                )

                # Reconstruct text from data (word-level)
                data_text = " ".join([
                    data["text"][i]
                    for i in range(len(data["text"]))
                    if data["text"][i].strip()
                ])

                # Use whichever gives more text
                raw_text = data_text if len(data_text) > len(raw_string) else raw_string

                # Calculate confidence
                confidences = [
                    int(data["conf"][i])
                    for i in range(len(data["conf"]))
                    if str(data["conf"][i]).isdigit() and int(data["conf"][i]) > 0
                ]
                avg_conf = sum(confidences) / len(confidences) if confidences else 0

                # Clean text
                clean = clean_ocr_text(raw_text)

                # Score
                score = score_result(clean, avg_conf)

                if clean and score > 0:
                    results.append({
                        "text": clean,
                        "confidence": round(avg_conf, 1),
                        "score": score,
                        "method": f"{var_name}_{psm_name}",
                        "word_count": len(clean.split()),
                    })

            except Exception as e:
                continue

    # Sort by score
    results.sort(key=lambda x: x["score"], reverse=True)

    if results:
        # Try ensemble for better results
        best_result = results[0].copy()

        # If top results are close in score, try ensemble
        if len(results) > 2 and results[1]["score"] > best_result["score"] * 0.8:
            ensemble_text = ensemble_results(results)
            if len(ensemble_text) > len(best_result["text"]):
                best_result["text"] = ensemble_text
                best_result["method"] += "_ensemble"

        return best_result

    return {"text": "", "confidence": 0, "score": 0, "method": "none"}


# ============================================================
# API ENDPOINTS
# ============================================================

class OcrResult(BaseModel):
    status: str
    text: str | None = None
    confidence: float | None = None
    language: str | None = None
    word_count: int | None = None
    method: str | None = None
    is_balochi: bool = False
    message: str | None = None


def validate_image_file(filename: str, content_type: str) -> bool:
    """Check if file is a supported image type."""
    # Check by extension
    ext = Path(filename or "").suffix.lower()
    if ext in SUPPORTED_EXTENSIONS:
        return True

    # Check by content type
    if content_type and content_type.startswith("image/"):
        return True

    return False


@router.post("/ocr", response_model=OcrResult)
async def extract_text(file: UploadFile = File(...)):
    """
    Extract Balochi text from an image.
    Supports: PNG, JPG, JPEG, WebP, BMP, TIFF, GIF, and more.
    """

    # Validate file type
    if not validate_image_file(file.filename or "", file.content_type or ""):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Supported: {', '.join(sorted(SUPPORTED_EXTENSIONS))}"
        )

    # Read file
    contents = await file.read()
    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="Empty file.")

    if len(contents) > 15 * 1024 * 1024:  # 15MB limit
        raise HTTPException(status_code=413, detail="File too large. Max 15MB.")

    # Save to temp
    temp_dir = tempfile.mkdtemp()
    temp_path = Path(temp_dir) / f"upload_{file.filename or 'image.png'}"

    try:
        with open(temp_path, "wb") as f:
            f.write(contents)

        # Open image with PIL
        try:
            image = Image.open(temp_path)
            image.load()  # Force load to catch corrupt images
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid or corrupt image file: {str(e)}"
            )

        # Handle multi-frame images (GIF, TIFF)
        try:
            frame_count = getattr(image, "n_frames", 1)
        except Exception:
            frame_count = 1

        # For multi-frame, use the first frame
        if frame_count > 1:
            image.seek(0)

        # Try Balochi first
        best_result = run_multi_pass_ocr(image)

        # Check if we got meaningful Balochi text
        has_balochi = has_balochi_text(best_result["text"])

        if not best_result["text"] or not has_balochi:
            # Try with English model as fallback for mixed content
            try:
                raw_eng = pytesseract.image_to_string(image, lang="eng", config="--psm 6 --oem 3")
                clean_eng = clean_ocr_text(raw_eng)

                # If English gave better results, use it
                if len(clean_eng) > len(best_result["text"]):
                    return OcrResult(
                        status="success",
                        text=clean_eng,
                        confidence=0,
                        language="eng",
                        word_count=len(clean_eng.split()),
                        is_balochi=False,
                        message="English model used (Balochi model may need more training data)."
                    )
            except:
                pass

            # Try Balochi with different config as last resort
            try:
                raw_final = pytesseract.image_to_string(
                    image, lang=TESSERACT_LANG,
                    config="--psm 3 --oem 1 -c tessedit_char_whitelist=abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZáéíóúÁÉÍÓÚñÑçÇĀāĒēĪīŌōŪū .,!?;:-"
                )
                clean_final = clean_ocr_text(raw_final)
                if clean_final:
                    best_result["text"] = clean_final
                    best_result["confidence"] = 0
                    best_result["method"] = "whitelist_fallback"
            except:
                pass

        if not best_result["text"]:
            return OcrResult(
                status="success",
                text="",
                confidence=0,
                word_count=0,
                is_balochi=False,
                message="No text detected. Try a clearer or higher resolution image, or ensure the image contains Balochi text."
            )

        return OcrResult(
            status="success",
            text=best_result["text"],
            confidence=best_result["confidence"],
            language=TESSERACT_LANG if has_balochi else "mixed",
            word_count=best_result["word_count"],
            method=best_result.get("method", ""),
            is_balochi=has_balochi,
            message="Text extracted successfully." if has_balochi else "Text extracted, but may not be Balochi."
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR Error: {str(e)}")

    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


@router.post("/ocr-batch", response_model=dict)
async def extract_text_batch(files: list[UploadFile] = File(...)):
    """Extract text from multiple images."""

    if len(files) > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 images per batch.")

    results = []

    for i, file in enumerate(files):
        try:
            if not validate_image_file(file.filename or "", file.content_type or ""):
                results.append({
                    "filename": file.filename,
                    "text": "",
                    "status": "error",
                    "error": "Unsupported file type"
                })
                continue

            temp_dir = tempfile.mkdtemp()
            temp_path = Path(temp_dir) / f"batch_{i}_{file.filename or 'image.png'}"
            contents = await file.read()

            with open(temp_path, "wb") as f:
                f.write(contents)

            image = Image.open(temp_path)
            if getattr(image, "n_frames", 1) > 1:
                image.seek(0)

            best = run_multi_pass_ocr(image)
            has_bal = has_balochi_text(best["text"])

            results.append({
                "filename": file.filename,
                "text": best["text"],
                "confidence": best["confidence"],
                "word_count": len(best["text"].split()) if best["text"] else 0,
                "is_balochi": has_bal,
                "status": "success" if best["text"] else "no_text"
            })

            shutil.rmtree(temp_dir, ignore_errors=True)

        except Exception as e:
            results.append({
                "filename": file.filename,
                "text": "",
                "error": str(e)[:100],
                "status": "error"
            })

    return {"status": "success", "results": results}


@router.get("/ocr-status")
async def ocr_status():
    """Check OCR status."""
    try:
        version = pytesseract.get_tesseract_version()
        return {
            "ready": True,
            "tesseract_version": str(version),
            "model": TESSERACT_LANG,
            "supported_formats": sorted(SUPPORTED_EXTENSIONS),
        }
    except Exception as e:
        return {
            "ready": False,
            "error": str(e),
            "model": TESSERACT_LANG,
        }