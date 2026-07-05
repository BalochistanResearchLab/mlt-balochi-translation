import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Logo from './Logo';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const timeline = [
  {
    phase: 'Phase 1 — Foundation',
    status: 'active',
    items: [
      'Arabic ↔ Látini transliteration engine (15,000+ pre-computed words)',
      'Digital dictionary — 16,252 Sayadganj + 4,222 Balochi-English entries',
      'Neural machine translation (MarianMT, 150K+ sentence pairs)',
      'Spell checker with edit-distance suggestions & auto-correct',
    ],
  },
  {
    phase: 'Phase 2 — NLP Toolkit',
    status: 'active',
    items: [
      'Part-of-speech tagger (§27 Gáltahr — Námgál, Kárgál, Námbadal…)',
      'Morphological analyzer (stem + affix + grammatical features)',
      'Lemmatizer & verb conjugator (present tense, §30)',
      'Named Entity Recognition (gazetteer-based locations & proper nouns)',
    ],
  },
  {
    phase: 'Phase 3 — Corpus & Data',
    status: 'planned',
    items: [
      'Build a 1M+ word balanced Balochi corpus (web crawl + books)',
      'Language identifier (Balochi vs Persian/Urdu/Arabic)',
      'BPE subword tokenizer for future transformer training',
      'Data augmentation pipeline (conjugation + pluralization)',
    ],
  },
  {
    phase: 'Phase 4 — Advanced AI',
    status: 'planned',
    items: [
      'Balochi BERT / language model fine-tuning',
      'Speech recognition (ASR) for Balochi audio',
      'Native TTS voice (text-to-speech)',
      'Real-time code-switching translation (Balochi-English mix)',
    ],
  },
];

const reasons = [
  {
    icon: '🌐',
    title: 'Digital Presence',
    desc: 'Balochi is spoken by millions, yet has almost no digital tools. Search engines, translation apps, and keyboards ignore it. We are changing that.',
  },
  {
    icon: '📜',
    title: 'Preserving Heritage',
    desc: 'Oral traditions, poetry, and historical texts are being lost. Digitization through NLP ensures they survive for future generations.',
  },
  {
    icon: '🎓',
    title: 'Education Access',
    desc: 'Balochi students need dictionaries, spell checkers, and grammar tools in their own language — not just in English or Urdu.',
  },
  {
    icon: '🤝',
    title: 'Community-Driven',
    desc: 'Every correction, every feedback, every dataset contribution makes the model better. This is AI built BY the community, FOR the community.',
  },
];

const AboutPage: React.FC = () => {
  useEffect(() => {
    document.title = 'About — BAIR · Balochistan AI Research';
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">



      {/* Hero */}
      <section className="pt-16 pb-16 px-6 md:px-14 text-center max-w-3xl mx-auto">
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-bold mb-6">
            About BAIR
          </span>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-6">
            Why we build{' '}
            <span className="bg-gradient-to-r from-teal-600 to-cyan-500 bg-clip-text text-transparent">
              for Balochi
            </span>
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Balochistan AI Research (BAIR)</strong> is an open-source
            initiative dedicated to promoting the Balochi language and its heritage by empowering it with
            artificial intelligence.
          </p>
        </motion.div>
      </section>

      {/* Why It Matters */}
      <section className="px-6 md:px-14 py-16 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">Why This Matters</h2>
            <p className="text-slate-600 max-w-lg mx-auto">Balochi is critically under-resourced in NLP. Here's why we can't afford to wait.</p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reasons.map((r, i) => (
              <motion.div
                key={r.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={i * 0.12}
                className="bg-white rounded-2xl border border-slate-100 p-6 hover:shadow-lg transition-shadow"
              >
                <div className="text-3xl mb-3">{r.icon}</div>
                <h3 className="font-bold text-lg mb-2">{r.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{r.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Roadmap */}
      <section className="px-6 md:px-14 py-20">
        <div className="max-w-3xl mx-auto">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-14">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">Our Roadmap</h2>
            <p className="text-slate-600 max-w-lg mx-auto">From foundational tools to advanced AI — a clear path forward.</p>
          </motion.div>
          <div className="space-y-6">
            {timeline.map((t, i) => (
              <motion.div
                key={t.phase}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={i * 0.15}
                className="bg-white rounded-2xl border border-slate-100 p-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    t.status === 'active'
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}>
                    {t.status === 'active' ? '● Active' : '○ Planned'}
                  </span>
                  <h3 className="font-bold text-lg">{t.phase}</h3>
                </div>
                <ul className="space-y-2">
                  {t.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                      <svg className="w-4 h-4 mt-0.5 flex-shrink-0 text-teal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>


    </div>
  );
};

export default AboutPage;
