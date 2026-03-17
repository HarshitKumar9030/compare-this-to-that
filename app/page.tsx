"use client";

import { useState } from "react";
import { compareItems } from "./actions";
import type { CompareFromUrlsResult } from "./lib/ai";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Link as LinkIcon, AlertCircle, ShoppingCart, Loader2, Sparkles, Plus, CheckCircle, XCircle, Download, Check } from "lucide-react";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function Home() {
  const [urlA, setUrlA] = useState("");
  const [urlB, setUrlB] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CompareFromUrlsResult | null>(null);

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlA || !urlB) {
      setError("Please provide two URLs to compare.");
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);

    const res = await compareItems(urlA, urlB);
    if (!res.success) {
      setError(res.error || "An unknown error occurred.");
    } else {
      setResult(res.data!);
    }
    setLoading(false);
  };

  const handleClear = () => {
    setUrlA("");
    setUrlB("");
    setResult(null);
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#2C3E3A] font-sans selection:bg-[#EBD8E2] overflow-x-hidden relative flex flex-col items-center">
      <BackgroundSquiggles />
      <ToastContainer position="bottom-right" autoClose={3000} hideProgressBar theme="light" />

      <main className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 z-10 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center w-full max-w-3xl mb-10 mt-8"
        >
          <div className="mx-auto w-fit flex items-center justify-center gap-3 mb-6">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#A87E8E]">
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="currentColor"/>
            </svg>
            <span className="tracking-[0.2em] text-[#A87E8E] text-xs sm:text-sm font-bold uppercase">AI Powered Comparison</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#A87E8E] scale-x-[-1]">
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="currentColor"/>
            </svg>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-4 sm:mb-6 text-[#2D2D2D]">
            Compare this <span className="text-[#B88A9F] italic px-1 font-serif">to that</span>.
          </h1>
          <p className="text-base sm:text-lg md:text-xl font-medium text-[#5C7168] px-4 md:px-12 leading-relaxed">
            Paste two product links below. We&apos;ll automatically extract the details and judge which is the smarter buy.
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleCompare}
          className="w-full max-w-4xl bg-white p-3 md:p-4 rounded-4xl sm:rounded-4xl flex flex-col md:flex-row gap-3 relative z-20"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <div className="flex-1 flex items-center bg-[#F4F6F5] rounded-3xl sm:rounded-4xl px-4 py-3 sm:py-4 transition-all group">
            <LinkIcon className="text-[#9DB1A9] group-focus-within:text-[#C4A4B1] w-5 h-5 sm:w-6 sm:h-6 mr-3 shrink-0 transition-colors" />
            <input
              type="url"
              placeholder="Paste first product URL"
              className="bg-transparent border-none outline-none w-full text-base sm:text-lg placeholder:text-[#ADBEB7] text-[#2C3E3A] font-medium"
              value={urlA}
              onChange={(e) => setUrlA(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="hidden md:flex shrink-0 items-center justify-center text-[#C4A4B1]/60 px-2">
            <Plus className="w-5 h-5" strokeWidth={3} />
          </div>

          <div className="flex-1 flex items-center bg-[#F4F6F5] rounded-3xl sm:rounded-4xl px-4 py-3 sm:py-4 transition-all group">
            <LinkIcon className="text-[#9DB1A9] group-focus-within:text-[#C4A4B1] w-5 h-5 sm:w-6 sm:h-6 mr-3 shrink-0 transition-colors" />
            <input
              type="url"
              placeholder="Paste second product URL"
              className="bg-transparent border-none outline-none w-full text-base sm:text-lg placeholder:text-[#ADBEB7] text-[#2C3E3A] font-medium"
              value={urlB}
              onChange={(e) => setUrlB(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-[#2C3E3A] hover:bg-[#1E2B28] active:scale-[0.98] text-[#F6F6F2] font-semibold text-base sm:text-lg px-6 sm:px-8 py-3 sm:py-4 rounded-3xl sm:rounded-4xl transition-all flex items-center justify-center gap-2 focus:outline-none disabled:opacity-70 disabled:hover:bg-[#2C3E3A] disabled:active:scale-100"
          >
            {loading ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" /> : <Search className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />}
            {loading ? "Analyzing..." : "Compare"}
          </button>
        </motion.form>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              className="mt-6 bg-[#FFE1D9] text-[#B04C4C] px-6 py-4 rounded-3xl flex items-center gap-3 overflow-hidden"
            >
              <AlertCircle className="shrink-0" />
              <p className="font-medium">{error}</p>
            </motion.div>
          )}

          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
              transition={{ duration: 0.4 }}
              className="mt-20 flex flex-col justify-center items-center gap-8"
            >
              <CustomSquiggleLoader />
              <p className="text-xl font-medium text-[#7D938A] animate-pulse">Running advanced AI analysis...</p>
            </motion.div>
          )}

          {result && !loading && (
            <ResultView key="result" data={result} onClear={handleClear} />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// --- Components ---

function ResultView({ data, onClear }: { data: CompareFromUrlsResult; onClear: () => void }) {
  const { comparison, crawlA, crawlB } = data;
  const c = comparison;

  const handleSave = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="mt-16 w-full flex flex-col gap-10 pb-20 mx-auto max-w-5xl"
    >
      {/* Soft Pastel Verdict Header */}
      <div className="bg-[#EAF0EE] p-8 md:p-14 rounded-4xl text-center w-full relative overflow-hidden">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6 leading-tight text-[#2D2D2D] relative z-10">
          <span className="flex text-xs sm:text-sm uppercase tracking-[0.2em] mb-4 font-bold items-center justify-center gap-2 text-[#7D938A]">
            <Sparkles className="w-4 h-4" /> The Verdict
          </span>
          {c.winnerName === "Tie" ? "It's a tie." : <>{c.winnerName} <span className="font-serif italic text-[#638276] font-normal">takes the crown.</span></>}
        </h2>
        <p className="text-base sm:text-lg md:text-xl font-medium text-[#5C7168] leading-relaxed max-w-2xl mx-auto relative z-10">
          {c.verdict}
        </p>
      </div>

      {/* Side-by-Side Cards (No borders/shadows) */}
      <div className="flex flex-col md:flex-row gap-6 sm:gap-8 w-full">
        <ProductCard
          side={c.productA}
          platform={crawlA.platform}
          isWinner={c.winner === "A" || c.winner === "tie"}
          cardBg="bg-[#F9ECEF]"
          accentColor="text-[#B88A9F]"
          accentBg="bg-[#B88A9F]"
        />
        <ProductCard
          side={c.productB}
          platform={crawlB.platform}
          isWinner={c.winner === "B" || c.winner === "tie"}
          cardBg="bg-[#EBF0F8]"
          accentColor="text-[#8DA3C9]"
          accentBg="bg-[#8DA3C9]"
        />
      </div>

      {/* Use Cases Sections */}
      <div className="flex flex-col md:flex-row gap-6 sm:gap-8 w-full">
        <div className="flex-1 bg-[#F4F6F5] p-8 md:p-10 rounded-4xl">
          <h3 className="text-xl font-bold mb-6 flex items-start gap-4 text-[#333]">
            <span className="shrink-0 w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#B88A9F] font-bold mt-1">A</span>
            <div className="flex flex-col">
              <span className="text-[#333] mb-1">Why choose</span>
              <span className="text-[#B88A9F] leading-snug">{c.productA.product.name}</span>
            </div>
          </h3>
          <ul className="space-y-4">
            {c.useCases.chooseA.map((uc, i) => (
              <li key={i} className="flex gap-4 items-start font-medium text-base text-[#5C7168]">
                <Check className="shrink-0 mt-0.5 text-[#B88A9F] w-5 h-5" strokeWidth={3} />
                <span className="leading-relaxed">{uc}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex-1 bg-[#F4F6F5] p-8 md:p-10 rounded-4xl">
          <h3 className="text-xl font-bold mb-6 flex items-start gap-4 text-[#333]">
            <span className="shrink-0 w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#8DA3C9] font-bold mt-1">B</span>
            <div className="flex flex-col">
              <span className="text-[#333] mb-1">Why choose</span>
              <span className="text-[#8DA3C9] leading-snug">{c.productB.product.name}</span>
            </div>
          </h3>
          <ul className="space-y-4">
            {c.useCases.chooseB.map((uc, i) => (
              <li key={i} className="flex gap-4 items-start font-medium text-base text-[#5C7168]">
                <Check className="shrink-0 mt-0.5 text-[#8DA3C9] w-5 h-5" strokeWidth={3} />
                <span className="leading-relaxed">{uc}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-center mt-4 gap-4 w-full">
        <button
          onClick={handleSave}
          className="bg-[#F4F6F5] text-[#5C7168] hover:bg-[#EAF0EE] font-semibold px-8 py-4 rounded-full transition-colors flex items-center justify-center gap-2"
        >
          <Download className="w-5 h-5" />
          Save as PDF
        </button>
        <button
          onClick={onClear}
          className="bg-[#4A5D56] text-white hover:bg-[#3D4D47] font-bold px-8 py-4 rounded-full transition-colors"
        >
          Start New Comparison
        </button>
      </div>
    </motion.div>
  );
}

function ProductCard({
  side,
  platform,
  isWinner,
  cardBg,
  accentColor,
  accentBg
}: {
  side: import("./lib/ai").ComparisonSide;
  platform: string;
  isWinner: boolean;
  cardBg: string;
  accentColor: string;
  accentBg: string;
}) {
  const p = side.product;

  return (
    <div className={`${cardBg} rounded-4xl p-8 md:p-10 flex flex-col relative w-full flex-1 overflow-hidden`}>
      <div className="relative z-10 flex flex-col h-full">
        {/* Header - Fixed Winner Overflow */}
        <div className="flex flex-col mb-8 min-h-35">
          <div className="flex justify-between items-start gap-4 mb-4">
            <h3 className="text-2xl font-bold leading-tight line-clamp-3 text-[#2D2D2D]" title={p.name}>{p.name}</h3>
            {isWinner && (
              <div className="bg-white px-4 py-2 rounded-full shrink-0 flex items-center justify-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className={accentColor}>
                  <path d="M12 1L14.75 6.75L21.5 7.5L16.5 12.25L18 18.5L12 15L6 18.5L7.5 12.25L2.5 7.5L9.25 6.75L12 1ZM12 4.5L10.25 8.25L6.25 8.75L9 11.75L8 15.5L12 13.5L16 15.5L15 11.75L17.75 8.75L13.75 8.25L12 4.5Z" fill="currentColor"/>
                </svg>
                <span className={`text-[10px] font-black uppercase tracking-widest ${accentColor}`}>Winner</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#7D7D7D] mt-auto">
            {p.brand && <span className="bg-white/60 px-3 py-1.5 rounded-full">{p.brand}</span>}
            <span className="bg-white/60 px-3 py-1.5 rounded-full capitalize flex items-center gap-1"><ShoppingCart className="w-3.5 h-3.5"/> {platform}</span>
          </div>
        </div>

        {/* Price & Link */}
        <div className="flex flex-col xs:flex-row items-baseline justify-between mb-10 gap-6">
          <div>
            <span className="block text-xs uppercase tracking-widest font-bold opacity-50 mb-2">Price</span>
            <p className="font-extrabold text-4xl tracking-tighter text-[#2D2D2D]">
              {p.currency === "USD" ? "$" : p.currency === "INR" ? "₹" : ""}
              {p.price?.toLocaleString() || "N/A"}
            </p>
          </div>
          {p.productUrl && (
            <a
              href={p.productUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-[#333] hover:bg-white/80 w-full xs:w-auto px-6 py-3.5 rounded-full font-bold flex items-center justify-center gap-2 transition-colors text-sm shrink-0"
            >
              View Store
            </a>
          )}
        </div>

        <div className="bg-white/40 p-6 rounded-3xl mb-8">
            <p className="font-medium text-[#555] leading-relaxed">
            {side.summary}
            </p>
        </div>

        <div className="flex flex-col gap-8 mb-10 mt-auto bg-white/40 p-6 rounded-3xl">
          <div>
            <h4 className={`font-bold uppercase tracking-wider text-xs mb-4 flex items-center gap-2 ${accentColor}`}>
              <CheckCircle className="w-4 h-4" /> Pros
            </h4>
            <ul className="space-y-3">
              {side.pros.map((pro, i) => (
                <li key={i} className="flex gap-3 text-sm font-medium text-[#555] leading-snug">
                  <div className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${accentBg}`}></div>
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold uppercase tracking-wider text-xs mb-4 flex items-center gap-2 text-[#C48E8E]">
              <XCircle className="w-4 h-4" /> Cons
            </h4>
            <ul className="space-y-3">
              {side.cons.map((con, i) => (
                <li key={i} className="flex gap-3 text-sm font-medium text-[#555] leading-snug">
                  <div className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 bg-[#C48E8E]"></div>
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Flat Scores */}
        <div className="bg-white/50 p-6 rounded-3xl mt-auto">
          <h4 className="font-bold uppercase tracking-wider text-xs text-[#777] mb-5 flex items-center justify-between">
            <span>Scores</span>
            <span className="bg-white text-[#333] px-2 py-1 rounded-full text-[10px]">{side.score.overall}/10 Overall</span>
          </h4>
          <div className="space-y-4">
            <ScoreBar label="Value" score={side.score.valueForMoney} max={10} color="bg-[#5C7168]" />
            <ScoreBar label="Perf" score={side.score.performance} max={10} color="bg-[#8DA3C9]" />
            <ScoreBar label="Features" score={side.score.features} max={10} color="bg-[#B88A9F]" />
            <ScoreBar label="Design" score={side.score.design} max={10} color="bg-[#EABDC7]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreBar({ label, score, max, color }: { label: string; score: number; max: number; color: string }) {
  const percentage = Math.min(100, Math.max(0, (score / max) * 100));

  return (
    <div className="flex flex-col gap-1.5 group">
      <div className="flex justify-between items-end">
        <span className="text-xs font-bold text-[#555]">{label}</span>
        <span className="font-black text-xs text-[#333]">{score.toFixed(1)}</span>
      </div>
      <div className="h-2.5 w-full bg-[#E5E5E5] rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${percentage}%` }}
          viewport={{ once: true, margin: "-20px" }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className={`h-full rounded-full ${color}`}
        />
      </div>
    </div>
  );
}

// --- Custom Squiggle Loader ---

function CustomSquiggleLoader() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-32 h-16 relative flex items-center justify-center mt-4"
    >
      <motion.svg
        viewBox="0 0 200 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <motion.path
          d="M 20,50 C 40,20 60,80 80,50 C 100,20 120,80 140,50 C 160,20 180,80 180,50"
          stroke="#B88A9F"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, pathOffset: 0 }}
          animate={{
            pathLength: [0, 1, 1, 0],
            pathOffset: [0, 0, 1, 1],
          }}
          transition={{
            duration: 2.5,
            ease: "linear",
            repeat: Infinity,
            repeatType: "loop"
          }}
        />
      </motion.svg>
    </motion.div>
  );
}

// --- Decorative Background SVG ---
function BackgroundSquiggles() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <motion.svg 
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ duration: 1.5 }}
        className="absolute top-[-5%] right-[-5%] w-125 h-125 text-[#F3E5ED]" viewBox="0 0 200 200">
        <path fill="currentColor" d="M48.2,-64.5C64.3,-53.4,80.7,-43.3,86.1,-28.9C91.4,-14.6,85.6,3.9,76.5,18.8C67.5,33.7,55.1,44.9,41.9,54.7C28.7,64.5,14.3,73,-0.6,73.8C-15.6,74.7,-31.2,67.8,-43.9,57.7C-56.6,47.7,-66.4,34.5,-73.4,19.3C-80.4,4.2,-84.6,-13.2,-78.9,-27.6C-73.1,-42,-57.4,-53.5,-42.2,-64.8C-27,-76.1,-13.5,-87,1.8,-89.4C17.1,-91.7,34.2,-83.1,48.2,-64.5Z" transform="translate(100 100)" />
      </motion.svg>
      <motion.svg 
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ duration: 1.5, delay: 0.2 }}
        className="absolute bottom-[-10%] left-[-10%] w-150 h-150 text-[#E0EBE6]" viewBox="0 0 200 200">
        <path fill="currentColor" d="M51.3,-69.3C66.5,-59.6,78.8,-44.6,85.5,-27.1C92.2,-9.5,93.4,10.6,85.5,27.5C77.6,44.4,60.6,58.1,42.7,66.8C24.8,75.4,6.1,79.1,-11.9,76.5C-29.8,73.8,-47.1,65,-61.4,51.8C-75.7,38.5,-87,20.9,-88.4,2.5C-89.7,-15.8,-81.1,-34.9,-68.1,-50C-55,-65.2,-37.4,-76.3,-20,-79.8C-2.6,-83.2,14.6,-79.1,36,-79.1C51.3,-69.3,51.3,-69.3,51.3,-69.3Z" transform="translate(100 100)" />
      </motion.svg>
    </div>
  );
}

