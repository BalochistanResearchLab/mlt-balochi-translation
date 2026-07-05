# BAIR Balochi LLM — Gemma-3 Training Pipeline

This folder contains everything needed to fine-tune Google's Gemma-3 model on the Balochi language.

## 📊 Dataset Stats
- **Total corpus:** 2,947,699 words (19 text files)
- **Instruction pairs generated:** 491 (train: 441, val: 50)
- **Types:** Q&A (384), Completion (47), Translation (31), Summary (29)
- **Tokenizer corpus:** 24.5 MB

## 🚀 Quick Start (Google Colab)

1. Upload this entire `training/` folder to Google Colab
2. Select **Runtime → T4 GPU**
3. Set your `HF_TOKEN` in Colab Secrets (key icon 🔑)
4. Get Gemma access at: https://huggingface.co/google/gemma-3-4b-it
5. Open `colab_notebook.ipynb` and run all cells

**Training time:** 2-4 hours on T4 GPU

## 📁 File Structure

```
training/
├── colab_notebook.ipynb     ← Run this in Google Colab
├── 01_prepare_dataset.py    ← Processes raw .txt files → JSONL
├── 02_train_tokenizer.py    ← Trains custom BPE tokenizer
├── 03_train_gemma3.py       ← Fine-tunes Gemma-3 with LoRA
├── 04_test_model.py         ← Tests the trained model
├── README.md                ← This file
├── data/
│   ├── raw/                 ← Your 19 .txt corpus files
│   └── processed/
│       ├── train.jsonl      ← Training data (441 pairs)
│       ├── val.jsonl        ← Validation data (50 pairs)
│       └── tokenizer_corpus.txt
└── tokenizer/               ← Trained tokenizer output
```

## 🔧 Configuration

Edit `03_train_gemma3.py` to change:

| Parameter | Default | Description |
|-----------|---------|-------------|
| `MODEL_NAME` | `gemma-3-4b-it` | Base model (use `gemma-3-2b-it` for faster) |
| `LORA_R` | 16 | LoRA rank (higher = more capacity) |
| `EPOCHS` | 3 | Number of training passes |
| `BATCH_SIZE` | 2 | Batch size (reduce if OOM) |
| `MAX_SEQ_LEN` | 512 | Max sequence length |

## 🎯 After Training

1. **Download** the LoRA adapter from Colab
2. **Upload** to HuggingFace Hub (see notebook Step 7)
3. **Update** `backend/services/translator.py` to use the new model

## 📝 Notes

- The dataset is small (491 pairs). For better results, collect more parallel data.
- LoRA fine-tuning preserves Gemma's general knowledge while adding Balochi.
- The custom tokenizer reduces Balochi text from ~5 tokens/word to ~2 tokens/word.
