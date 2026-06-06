# Balochi Translator AI

A full-stack web application designed to bridge the language gap by providing intelligent translation between English and Balochi. The platform features a fine-tuned neural machine translation (NMT) model and a community-driven feedback loop for continuous improvement.

## 🚀 Features
- **Neural Machine Translation:** Powered by a fine-tuned MarianMT model for high-quality language conversion.
- **Intelligent Routing:** Automatically detects input language and routes to the appropriate translation engine.
- **Community Feedback Loop:** Built-in reporting system allowing users to suggest improvements, helping the model evolve over time.
- **Modern Architecture:** A clean separation of concerns using a Django REST Framework backend and a responsive Next.js frontend.

## 🛠 Tech Stack
- **AI/ML:** Hugging Face `transformers`, `torch`, `sentencepiece`
- **Backend:** Django, Django REST Framework, `langdetect`
- **Frontend:** Next.js (App Router), Tailwind CSS, TypeScript
- **Database:** SQLite (Development) / PostgreSQL (Production)

## 📋 Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- [Download the model files](INSERT_LINK_HERE)

### Installation

1. **Clone the repository:**
```bash
   git clone https://github.com/shehzadkhalid87/balochi-translator-ai.git
   cd balochi-translator-ai
```
2. **Setup Backend:**
```bash
   cd balochi-app/backend
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   python manage.py runserver
```
3. **Setup Frontend:**
```bash
   cd ../frontend
   npm install
   npm run dev
```
## 📝 Data Acknowledgments
This project relies on the Balochi-Latin-Corpus to power its translation capabilities. I am incredibly grateful to the contributors who curated and shared this data, which is essential for the advancement of Balochi language technology.

Source: [Balochi-Latin-Corpus by aynkader](https://github.com/aynkader/Balochi-Latin-Corpus)

## 🤝 Contributing
I am actively collecting data to improve the accuracy of the Balochi model. If you notice an incorrect translation, please use the "Report Mistake" feature within the application. All user-submitted corrections are reviewed and integrated into future training iterations.

## 📜 License
Distributed under the MIT License. See LICENSE for more information.
