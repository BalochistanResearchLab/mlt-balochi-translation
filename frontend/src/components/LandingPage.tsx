import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Logo from './Logo';

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.11, duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  }),
};

const features = [
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: 'Lightning Fast',
    desc: 'Real-time neural translation powered by a MarianMT model - results in seconds.',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    ),
    title: 'Unidirectional',
    desc: 'Translates English → Balochi and Balochi → English with swappable models.',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
      </svg>
    ),
    title: 'Community Feedback',
    desc: 'Rate translations, flag mistakes, and submit corrections — building a golden dataset to continuously improve the model.',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
    title: 'Latin Script Support',
    desc: 'Specialised in Balochi written in Latin script — a modern, accessible representation for digital communication.',
  },
];

const steps = [
  {
    num: '01',
    title: 'Type your text',
    desc: "Enter English or Balochi (Latini) text in the input box — then swap the languages to translate.",
  },
  {
    num: '02',
    title: 'Get instant translation',
    desc: 'Our MarianMT neural model — trained on 21,000+ sentence pairs — translates with high accuracy. Then swap the languages to translate back.',
  },
  {
    num: '03',
    title: 'Rate & improve',
    desc: 'Give a thumbs up for good translations, or report a mistake with your correction to help train the next version.',
  },
];

const stats = [
  { value: '21K+', label: 'Translations trained on', link: '#how-it-works' },
  { value: 'Latin', label: 'Script supported', link: null },
  { value: 'Open', label: 'Community feedback loop', link: null },
  { value: 'Free', label: 'Always free to use', link: null },
];

const LandingPage: React.FC = () => {
  // const isAuthenticated = !!localStorage.getItem('token');
  // With auth disabled, we always direct to chat

  useEffect(() => {
    document.title = "Balochi AI Translator - Balochi to English & English to Balochi AI Translation";

    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', 'Experience the best Balochi AI Translator for accurate Balochi to English and English to Balochi translation. Bridge the language gap with our intelligent AI-powered Balochi language tool.');

    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta');
      metaKeywords.setAttribute('name', 'keywords');
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.setAttribute('content', 'Balochi AI, Balochi Translator, Balochi to English, English to Balochi, Balochi language AI, Balochi translation, AI translation, Balochi Latini');
  }, []);

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans overflow-x-hidden selection:bg-blue-500/30">

      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-14 py-3 md:py-4 bg-white/95 backdrop-blur-sm border-b border-gray-100">
        <Logo size="sm" wordmarkLight={false} />
        <div className="flex items-center">
          <Link
            to="/chat"
            className="text-sm font-semibold px-5 py-2.5 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            Start Translating
          </Link>
        </div>
      </nav>

      {/* Hero - Removed heavy background shades */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-32 md:pt-40 pb-20">
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-white text-[13px] font-bold mb-8 shadow-lg shadow-blue-200/50">
             Version 1.2 basic · Balochi → English is now available
        </span>
     </motion.div>

        <motion.h1
          variants={fadeUp} initial="hidden" animate="visible" custom={1}
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.2] mb-6 max-w-4xl"
        >
          Bridge the Language Gap
          <br />
          <span className="text-blue-600">
            with Intelligent AI
          </span>
        </motion.h1>

        <motion.p
          variants={fadeUp} initial="hidden" animate="visible" custom={2}
          className="text-base md:text-lg text-gray-600 max-w-2xl mb-10 leading-relaxed"
        >
          Balóchi-Látini AI Translation uses a neural model trained on 21k+ sentence pairs
          to deliver fast, accurate English ↔ Balochi results - helping preserve a language for the digital age.
        </motion.p>

        <motion.div
          variants={fadeUp} initial="hidden" animate="visible" custom={3}
          className="flex flex-col sm:flex-row gap-4 items-center"
        >
          <Link
            to="/chat"
            className="group inline-flex items-center gap-2 px-8 py-3 rounded-full bg-blue-600 text-white font-semibold shadow-md hover:bg-blue-700 transition-all duration-300"
          >
            Start Translating
            <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200 text-sm font-medium"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            How it works
          </a>
        </motion.div>

        {/* Demo preview card */}
        <motion.div
          variants={fadeUp} initial="hidden" animate="visible" custom={4}
          className="mt-20 w-full max-w-2xl mx-auto"
        >
          <div className="rounded-2xl bg-white border border-gray-200 shadow-lg p-6">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <div className="w-3 h-3 rounded-full bg-emerald-400" />
              <span className="ml-auto text-xs text-gray-500 font-mono">Balóchi Látini AI</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-2">English</p>
                <p className="text-gray-800">How are you?</p>
              </div>
              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">Balóchi Látini</p>
                <p className="text-gray-900 font-medium">taw chón ay?</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
              <svg className="w-3 h-3 text-emerald-500" fill="currentColor" viewBox="0 0 8 8">
                <circle cx="4" cy="4" r="3" />
              </svg>
              Neural translation · Trained on 21K+ pairs · High confidence
            </div>
          </div>
        </motion.div>
      </section>

      {/* Stats bar */}
      <section className="px-6 md:px-14 py-12 border-y border-gray-100">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.15}
              className="text-center"
            >
              {s.link ? (
                <a href={s.link} className="group block">
                  <p className="text-3xl md:text-4xl font-bold text-blue-600 group-hover:text-blue-700 transition-colors">
                    {s.value}
                  </p>
                  <p className="text-xs text-gray-500 mt-1 group-hover:text-gray-700 underline decoration-gray-300">
                    {s.label}
                  </p>
                </a>
              ) : (
                <>
                  <p className="text-3xl md:text-4xl font-bold text-gray-900">{s.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                </>
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 md:px-14 py-16 md:py-24 max-w-5xl mx-auto">
        <motion.div
          variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Features</span>
          <h2 className="text-3xl md:text-4xl font-bold mt-3 text-gray-900">Built for accuracy and speed</h2>
          <p className="text-gray-600 mt-3 max-w-md mx-auto">
            Every detail is crafted to make cross-language communication fast, reliable, and accessible.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.12}
              className="group rounded-xl bg-white border border-gray-100 hover:border-gray-200 hover:shadow-md p-6 transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 mb-4">
                {f.icon}
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{f.title}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="px-6 md:px-14 py-16 md:py-24 bg-gray-50">
        <div className="max-w-3xl mx-auto">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">How it works</span>
            <h2 className="text-3xl md:text-4xl font-bold mt-3 text-gray-900">Three steps to clarity</h2>
            <p className="text-gray-600 mt-3 max-w-md mx-auto">
              Our model was trained on 21,000+ curated English–Balochi sentence pairs and improves continuously.
            </p>
          </motion.div>
          <div className="space-y-4">
            {steps.map((s, i) => (
              <motion.div
                key={s.num}
                variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.2}
                className="flex items-start gap-5 p-6 rounded-xl bg-white border border-gray-100 hover:shadow-md transition-shadow"
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <span className="text-sm font-bold text-blue-600">{s.num}</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">{s.title}</h3>
                  <p className="text-gray-600 text-sm">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 md:px-14 py-8 border-t border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4 text-gray-500 text-xs bg-gray-50/50">
        <div className="flex items-center gap-4">
          <Logo size="sm" wordmarkLight={false} />
          <div className="flex items-center gap-1.5 px-2 py-0.2 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-wider border border-blue-200">
            v1.2 basic
          </div>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/privacy" className="hover:text-blue-600 transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-blue-600 transition-colors">Terms of Service</Link>
          <Link to="/feedback" className="hover:text-blue-600 transition-colors">Feedback</Link>
        </div>
        <p>&copy; {new Date().getFullYear()} Balóchi-Látini AI Translation. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;