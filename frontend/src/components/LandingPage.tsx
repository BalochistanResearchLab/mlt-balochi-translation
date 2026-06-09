import React from 'react';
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
    desc: 'Real-time neural translation powered by a fine-tuned MarianMT model - results in seconds.',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    ),
    title: 'Bidirectional',
    desc: 'Translates English → Balochi and Balochi → English with automatic language detection.',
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
    desc: "Enter English or Balochi (Latin) text in the input box — the AI auto-detects which language you're typing.",
  },
  {
    num: '02',
    title: 'Get instant translation',
    desc: 'Our fine-tuned MarianMT neural model — trained on 21,000+ sentence pairs — translates with high accuracy.',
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
  const isAuthenticated = !!localStorage.getItem('token');

  return (
    <div className="min-h-screen bg-[#070B18] text-white font-sans overflow-x-hidden selection:bg-blue-500/30">

      {/* ── Experimental disclaimer banner ── */}
      <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500/95 backdrop-blur-sm text-amber-950 text-center 
                      text-[10px] md:text-[12px] font-semibold px-4 py-1.5 md:py-2 leading-relaxed shadow-lg">
        ⚗️ <strong>Public Preview:</strong> AI is learning and may make mistakes.
        Please <Link to="/dashboard" className="underline underline-offset-2 hover:text-amber-800">report errors</Link> to help us improve Balochi translation.
      </div>

      {/* ── Nav ── */}
      <nav className="fixed top-[52px] md:top-[36px] left-0 right-0 z-50 flex items-center justify-between px-6 md:px-14 py-3 md:py-4
                      bg-[#070B18]/80 backdrop-blur-xl border-b border-white/[0.06]">
        <Logo size="sm" wordmarkLight />
        <div className="flex items-center gap-4">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
                Sign In
              </Link>
              <Link
                to="/signup"
                className="text-sm font-semibold px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500
                           transition-all duration-200 shadow-lg shadow-blue-900/40 hover:shadow-blue-700/50"
              >
                Sign Up
              </Link>
            </>
          ) : (
            <Link
              to="/dashboard"
              className="text-sm font-semibold px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500
                         transition-all duration-200 shadow-lg shadow-blue-900/40 hover:shadow-blue-700/50"
            >
              Open Dashboard →
            </Link>
          )}
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center
                          px-6 pt-52 md:pt-40 pb-20 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[900px] h-[600px]
                          bg-blue-700/18 rounded-full blur-[140px]" />
          <div className="absolute top-[30%] left-[38%] w-[500px] h-[400px]
                          bg-cyan-600/10 rounded-full blur-[100px]" />
        </div>
        <div className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.7) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.7) 1px,transparent 1px)',
            backgroundSize: '64px 64px',
          }} />

        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full
                           border border-amber-500/40 bg-amber-500/10 text-amber-300 text-[13px] font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Public Preview · Experimental AI Model
          </span>
        </motion.div>

        <motion.h1
          variants={fadeUp} initial="hidden" animate="visible" custom={1}
          className="text-3xl sm:text-4xl md:text-6xl lg:text-[72px] font-extrabold leading-[1.1] md:leading-[1.08] tracking-[-0.02em] mb-6 max-w-4xl"
        >
          Bridge the Language Gap
          <br />
          <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-cyan-400 bg-clip-text text-transparent">
            with Intelligent AI
          </span>
        </motion.h1>

        <motion.p
          variants={fadeUp} initial="hidden" animate="visible" custom={2}
          className="text-base md:text-lg text-slate-400 max-w-xl mb-10 leading-relaxed"
        >
          Balóchi-Látini AI Translation uses a fine-tuned neural model trained on 21,000+ sentence pairs
          to deliver fast, accurate English ↔ Balochi results - helping preserve a language for the digital age.
        </motion.p>

        <motion.div
          variants={fadeUp} initial="hidden" animate="visible" custom={3}
          className="flex flex-col sm:flex-row gap-3 items-center"
        >
          <Link
            to="/dashboard"
            className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-full
                       bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-[15px]
                       shadow-2xl shadow-blue-900/50 hover:shadow-blue-700/60
                       transition-all duration-300 hover:scale-[1.03]"
          >
            Start Translating
            <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-6 py-4 rounded-full border border-white/10
                       text-slate-300 hover:text-white hover:border-white/20 transition-all duration-200
                       text-sm font-medium"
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
          className="mt-20 w-full max-w-xl mx-auto"
        >
          <div className="relative">
            <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-blue-500/30 via-cyan-500/20 to-blue-500/30" />
            <div className="relative rounded-2xl bg-[#0D1424] border border-white/[0.07] p-5 shadow-2xl">
              <div className="flex items-center gap-2 mb-5 pb-4 border-b border-white/[0.06]">
                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                <div className="w-3 h-3 rounded-full bg-amber-400/60" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
                <span className="ml-auto text-[11px] text-slate-500 font-mono tracking-wide">Balóchi Látini AI</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] p-4">
                  <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2.5">🇬🇧 English</p>
                  <p className="text-slate-200 text-sm leading-relaxed">"How are you?"</p>
                </div>
                <div className="rounded-xl bg-blue-600/10 border border-blue-500/20 p-4">
                  <p className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-2.5">
                    <span className="font-bold text-cyan-300">Balóchi Látini</span>
                  </p>
                  <p className="text-slate-100 text-sm leading-relaxed font-medium">taw chón ay?</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-500">
                <svg className="w-3 h-3 text-emerald-400 flex-shrink-0" fill="currentColor" viewBox="0 0 8 8">
                  <circle cx="4" cy="4" r="3" />
                </svg>
                Neural translation · Trained on 21K+ pairs · High confidence
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Stats bar ── */}
      <section className="px-6 md:px-14 py-10 border-y border-white/[0.06] bg-white/[0.018]">
        <div className="max-w-3xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.15}
              className="text-center"
            >
              {s.link ? (
                <a href={s.link} className="group block">
                  <p className="text-3xl md:text-4xl font-black bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent
                                group-hover:from-cyan-400 group-hover:to-blue-400 transition-all duration-300">
                    {s.value}
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5 font-medium group-hover:text-slate-400 transition-colors underline underline-offset-2 decoration-slate-700">
                    {s.label}
                  </p>
                </a>
              ) : (
                <>
                  <p className="text-3xl md:text-4xl font-black bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    {s.value}
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5 font-medium">{s.label}</p>
                </>
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="px-6 md:px-14 py-16 md:py-28 max-w-5xl mx-auto">
        <motion.div
          variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-[11px] font-bold text-blue-400 uppercase tracking-[0.2em]">Features</span>
          <h2 className="text-3xl md:text-4xl font-bold mt-3 text-white">Built for accuracy and speed</h2>
          <p className="text-slate-400 mt-3 text-sm max-w-md mx-auto leading-relaxed">
            Every detail is crafted to make cross-language communication fast, reliable, and accessible.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.12}
              className="group rounded-2xl border border-white/[0.07] bg-white/[0.03]
                         hover:bg-white/[0.06] hover:border-blue-500/25
                         p-6 transition-all duration-300 cursor-default"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600/25 to-cyan-500/15
                              border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4
                              group-hover:scale-105 transition-transform duration-300">
                {f.icon}
              </div>
              <h3 className="text-[15px] font-semibold text-white mb-1.5">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="px-6 md:px-14 py-16 md:py-28 bg-white/[0.018] border-y border-white/[0.06]">
        <div className="max-w-3xl mx-auto">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-[0.2em]">How it works</span>
            <h2 className="text-3xl md:text-4xl font-bold mt-3 text-white">Three steps to clarity</h2>
            <p className="text-slate-400 mt-3 text-sm max-w-md mx-auto leading-relaxed">
              Our model was trained on 21,000+ curated English–Balochi sentence pairs and improves continuously
              through community feedback.
            </p>
          </motion.div>
          <div className="space-y-6">
            {steps.map((s, i) => (
              <motion.div
                key={s.num}
                variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.2}
                className="flex items-start gap-5 p-6 rounded-2xl border border-white/[0.06]
                           bg-white/[0.02] hover:bg-white/[0.04] transition-colors duration-200"
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600/20 to-cyan-500/10
                                border border-blue-500/20 flex items-center justify-center">
                  <span className="text-sm font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    {s.num}
                  </span>
                </div>
                <div className="pt-0.5">
                  <h3 className="text-[15px] font-semibold text-white mb-1">{s.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA inside how-it-works */}
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0.6}
            className="mt-10 text-center"
          >
            <Link
              to="/dashboard"
              className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-full
                         bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-[15px]
                         shadow-2xl shadow-blue-900/50 hover:shadow-blue-700/60
                         transition-all duration-300 hover:scale-[1.03]"
            >
              Start Translating Now
              <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Experimental disclaimer section ── */}
      <section className="px-6 md:px-14 py-16 max-w-3xl mx-auto">
        <motion.div
          variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-8 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30
                          flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-amber-300 mb-3">Experimental Model — Public Preview</h3>
          <p className="text-slate-400 text-sm leading-relaxed max-w-lg mx-auto">
            This is an experimental AI model for Balochi (Latin script) translation. It is still learning
            and may make mistakes. Please use the <strong className="text-slate-300">Thumbs Up / Thumbs Down</strong> and{' '}
            <strong className="text-slate-300">Report Mistake</strong> buttons to provide corrections —
            every piece of feedback directly improves the next model version.
          </p>
        </motion.div>
      </section>

      {/* ── CTA ── */}
      <section className="relative px-6 md:px-14 py-20 md:py-36 text-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[700px] h-[500px]
                          bg-blue-700/16 rounded-full blur-[120px]" />
        </div>
        <motion.div
          variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="relative max-w-xl mx-auto"
        >
          <span className="inline-block px-4 py-1.5 rounded-full border border-blue-500/25 bg-blue-500/10
                           text-blue-300 text-[12px] font-semibold uppercase tracking-widest mb-6">
            Get started free
          </span>
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4 leading-tight tracking-tight">
            Ready to start translating?
          </h2>
          <p className="text-slate-400 text-base mb-10 leading-relaxed">
            Free, fast, and open — join the effort to bring Balochi into the digital era.
          </p>
          <Link
            to="/dashboard"
            className="group inline-flex items-center gap-3 px-10 py-4 rounded-full
                       bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-base
                       shadow-2xl shadow-blue-900/50 hover:shadow-blue-700/60
                       hover:scale-[1.04] transition-all duration-300"
          >
            Start Translating
            <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/[0.06] px-6 md:px-14 py-8
                         flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 text-[13px]">
        <Logo size="sm" wordmarkLight />
        <p>&copy; {new Date().getFullYear()} Balóchi-Látini AI Translation. All rights reserved.</p>
        <p className="text-slate-600">Preserving Balochi through technology.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
