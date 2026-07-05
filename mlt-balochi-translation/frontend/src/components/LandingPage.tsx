import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Logo from './Logo';

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const stats = [
  { value: '16K+', label: 'Dictionary entries' },
  { value: '150K+', label: 'Translation pairs trained' },
  { value: '10', label: 'NLP tools built' },
  { value: 'Open', label: 'Source & free' },
];

const initiatives = [
  {
    icon: '🔁',
    title: 'Arabic ↔ Látini Converter',
    desc: 'Dictionary-first transliteration engine with 15,000+ pre-computed forms. Handles diacritics, clitics, and missing vowels intelligently.',
    link: '/nlp-suite',
    linkText: 'Try the NLP Suite',
  },
  {
    icon: '📖',
    title: 'Smart Dictionary (Labzgánj)',
    desc: 'Search 16,252 Balochi entries with English translations, syllable breakdown, and part-of-speech tagging — all offline.',
    link: '/nlp-suite',
    linkText: 'Search words',
  },
  {
    icon: '🤖',
    title: 'Neural Machine Translation',
    desc: 'MarianMT model trained on 150K+ English–Balochi sentence pairs. Real-time translation with community feedback loop.',
    link: '/chat',
    linkText: 'Start translating',
  },
  {
    icon: '✓',
    title: 'Spell Check & Auto-Correct',
    desc: 'Smart spell checker that detects broken conversions, suggests corrections via edit distance, and auto-corrects full sentences.',
    link: '/nlp-suite',
    linkText: 'Check spelling',
  },
];

const values = [
  {
    title: 'Preserve',
    desc: 'We digitize Balochi grammar, dictionaries, and literature — preserving our linguistic heritage for future generations.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    title: 'Empower',
    desc: 'We build AI tools that make Balochi usable in the digital world — translation, search, education, and communication.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h9v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    title: 'Open',
    desc: 'All our tools, data, and research are open source. We believe language technology belongs to the community.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
];

const LandingPage: React.FC = () => {
  useEffect(() => {
    document.title = 'BAIR — Balochistan AI Research · Balochi NLP & Translation';
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', 'BAIR — Balochistan AI Research. Empowering the Balochi language with AI: neural translation, NLP tools, dictionaries, and transliteration.');
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden">

      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-32 pb-20 overflow-hidden">
        {/* Background gradient mesh */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
        </div>

        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-bold mb-8">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
            BAIR · Balochistan AI Research
          </span>
        </motion.div>

        <motion.h1
          variants={fadeUp} initial="hidden" animate="visible" custom={1}
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.15] mb-6 max-w-4xl"
        >
          Empowering Balochi
          <br />
          <span className="bg-gradient-to-r from-teal-600 to-cyan-500 bg-clip-text text-transparent">
            with Artificial Intelligence
          </span>
        </motion.h1>

        <motion.p
          variants={fadeUp} initial="hidden" animate="visible" custom={2}
          className="text-base md:text-lg text-slate-600 max-w-2xl mb-10 leading-relaxed"
        >
          We build NLP tools, neural translators, and digital dictionaries to preserve and
          advance the Balochi language for the AI era. From Arabic↔Látini transliteration to
          machine translation — technology in service of heritage.
        </motion.p>

        <motion.div
          variants={fadeUp} initial="hidden" animate="visible" custom={3}
          className="flex flex-col sm:flex-row gap-4 items-center"
        >
          <a
            href="/nlp-suite.html"
            className="group inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold shadow-lg hover:shadow-xl hover:from-teal-700 hover:to-cyan-700 transition-all duration-300"
          >
            Explore NLP Suite
            <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </a>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-slate-300 text-slate-700 hover:border-teal-500 hover:text-teal-600 transition-all text-sm font-semibold"
          >
            Try AI Translation
          </Link>
        </motion.div>

        {/* Stats bar */}
        <motion.div
          variants={fadeUp} initial="hidden" animate="visible" custom={4}
          className="mt-20 w-full max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6"
        >
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-500 bg-clip-text text-transparent">
                {s.value}
              </p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* About BAIR */}
      <section id="about" className="px-6 md:px-14 py-20 md:py-28 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">About Us</span>
            <h2 className="text-3xl md:text-4xl font-bold mt-3">Who We Are</h2>
          </motion.div>

          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0.2}
            className="prose prose-lg max-w-none"
          >
            <p className="text-slate-700 text-lg leading-relaxed text-center">
              <strong className="text-slate-900">Balochistan AI Research (BAIR)</strong> is an initiative
              dedicated to promoting the Balochi language and its rich heritage by empowering it with
              artificial intelligence. We believe every language deserves a place in the digital future.
            </p>
            <p className="text-slate-600 text-base leading-relaxed mt-6 text-center">
              Balochi is spoken by millions across Pakistan, Iran, Afghanistan, and the Gulf — yet it
              remains critically under-resourced in NLP. No major tech company builds tools for Balochi.
              So we do. Our team builds transliteration engines, dictionaries, spell checkers, morphological
              analyzers, and neural translation models — all open source, all for the community.
            </p>
          </motion.div>

          {/* Values */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14">
            {values.map((v, i) => (
              <motion.div
                key={v.title}
                variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.15}
                className="bg-white rounded-2xl border border-slate-100 p-7 hover:shadow-lg transition-shadow"
              >
                <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600 mb-5">
                  {v.icon}
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">{v.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{v.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Initiatives / What We Build */}
      <section id="initiatives" className="px-6 md:px-14 py-20 md:py-28">
        <div className="max-w-5xl mx-auto">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="text-center mb-14"
          >
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">Our Work</span>
            <h2 className="text-3xl md:text-4xl font-bold mt-3">What We Build for Balochi</h2>
            <p className="text-slate-600 mt-4 max-w-lg mx-auto">
              From rule-based NLP to neural machine translation — tools that make Balochi usable online.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {initiatives.map((item, i) => (
              <motion.div
                key={item.title}
                variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.12}
                className="group rounded-2xl bg-white border border-slate-100 hover:border-teal-200 hover:shadow-xl p-7 transition-all duration-300"
              >
                <div className="text-3xl mb-4">{item.icon}</div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">{item.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-4">{item.desc}</p>
                {item.link === '/nlp-suite' ? (
                  <a
                    href="/nlp-suite.html"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-teal-600 hover:text-teal-700 group-hover:gap-2 transition-all"
                  >
                    {item.linkText}
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </a>
                ) : (
                  <Link
                    to={item.link}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-teal-600 hover:text-teal-700 group-hover:gap-2 transition-all"
                  >
                    {item.linkText}
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </Link>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission Statement */}
      <section id="mission" className="px-6 md:px-14 py-20 md:py-28 bg-gradient-to-br from-slate-900 via-teal-900 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full" style={{
            backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(14,165,183,0.3) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(20,184,166,0.3) 0%, transparent 50%)'
          }} />
        </div>
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          >
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Our Mission</span>
            <h2 className="text-3xl md:text-5xl font-bold mt-4 leading-tight">
              Technology should serve
              <br />
              <span className="bg-gradient-to-r from-cyan-400 to-teal-300 bg-clip-text text-transparent">
                all languages.
              </span>
            </h2>
            <p className="text-slate-300 text-lg mt-8 leading-relaxed">
              Balochi is a language of poetry, history, and identity for millions of people.
              We refuse to let it be left behind in the AI revolution. Every tool we build —
              every dictionary entry, every translation pair, every line of code — is a step
              toward a future where Balochi thrives online.
            </p>
            <p className="text-cyan-400 font-semibold text-base mt-6">
              BAIR á hamá medafá Balóchi zubán o eshi miresárá AI gón bedím kánag o bálánd kánag ent.
            </p>
            <p className="text-slate-400 text-sm mt-2 italic">
              "BAIR's sole purpose is to promote the Balochi language and its heritage by empowering it with AI."
            </p>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 md:px-14 py-20 text-center">
        <motion.div
          variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="max-w-2xl mx-auto"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to explore?</h2>
          <p className="text-slate-600 mb-8">
            Try our NLP tools, use the AI translator, or learn more about our mission.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/nlp-suite.html"
              className="px-8 py-3.5 rounded-full bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all"
            >
              Open NLP Suite
            </a>
            <Link
              to="/chat"
              className="px-8 py-3.5 rounded-full border border-slate-300 text-slate-700 hover:border-teal-500 hover:text-teal-600 font-semibold transition-all"
            >
              AI Translation
            </Link>
          </div>
        </motion.div>
      </section>

    </div>
  );
}
export default LandingPage;
