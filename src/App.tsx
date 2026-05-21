import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Languages, 
  Sparkles, 
  Copy, 
  Check, 
  Trash2, 
  History, 
  Globe, 
  Volume2, 
  MessageSquare, 
  CornerDownLeft, 
  Clock, 
  HelpCircle,
  Lightbulb,
  ArrowUpDown
} from "lucide-react";
import { TranslationResult, TranslationHistoryItem } from "./types";
import AudioPlayerBar from "./components/AudioPlayerBar";

export default function App() {
  const [inputText, setInputText] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [activeResult, setActiveResult] = useState<TranslationResult | null>(null);
  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedLang, setCopiedLang] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState("");

  // Clock updating for premium visual header
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("ko-KR", { 
        hour: "2-digit", 
        minute: "2-digit", 
        second: "2-digit",
        hour12: false 
      }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Use localStorage to preserve translation query history
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem("trilingual_translate_history");
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
    } catch (e) {
      console.error("Local storage error loading history:", e);
    }
  }, []);

  const saveToHistory = (original: string, result: TranslationResult) => {
    const newItem: TranslationHistoryItem = {
      id: Date.now().toString(),
      originalText: original,
      result: result,
      timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false }),
    };
    
    setHistory(prev => {
      const updated = [newItem, ...prev].slice(0, 20); // Keep last 20 queries safely
      localStorage.setItem("trilingual_translate_history", JSON.stringify(updated));
      return updated;
    });
  };

  const handleTranslate = async (textToTranslate = inputText) => {
    const trimmed = textToTranslate.trim();
    if (!trimmed) return;

    setIsTranslating(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "번역 및 가이드 생성 중에 오류가 발생했습니다.");
      }

      const result: TranslationResult = await response.json();
      setActiveResult(result);
      // If we typed it manually, ensure the input reflects what was translated
      if (textToTranslate !== inputText) {
        setInputText(textToTranslate);
      }
      saveToHistory(trimmed, result);
    } catch (error: any) {
      console.error("Translation Client error:", error);
      setErrorMessage(error?.message || "서버와 연결할 수 없거나 번역 도중 오류가 발생했습니다.");
    } finally {
      setIsTranslating(false);
    }
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => {
      const updated = prev.filter(item => item.id !== id);
      localStorage.setItem("trilingual_translate_history", JSON.stringify(updated));
      return updated;
    });
  };

  const clearAllHistory = () => {
    if (confirm("번역 기록을 모두 지우시겠습니까?")) {
      setHistory([]);
      localStorage.removeItem("trilingual_translate_history");
    }
  };

  const loadHistoryItem = (item: TranslationHistoryItem) => {
    setInputText(item.originalText);
    setActiveResult(item.result);
    setErrorMessage(null);
  };

  // Compile prompt formatting as strictly requested:
  // 영어: [번역문] (음성 포함)
  // 일본어: [번역문] (음성 포함)
  // 중국어: [번역문] (음성 포함)
  const compileFormattedOutput = (res: TranslationResult): string => {
    return [
      `영어: ${res.english} (음성 포함)`,
      `일본어: ${res.japanese} (음성 포함)`,
      `중국어: ${res.chinese} (음성 포함)`
    ].join("\n");
  };

  const copyText = (text: string, langKey: string) => {
    navigator.clipboard.writeText(text);
    if (langKey === "ALL") {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } else {
      setCopiedLang(langKey);
      setTimeout(() => setCopiedLang(null), 2000);
    }
  };

  // Custom chips for quick interaction
  const recommendChips = [
    { text: "이거 얼마인가요? 카드로 계산할게요.", label: "🛍️ 쇼핑 결제" },
    { text: "여기 근처에 괜찮은 맛집 좀 추천해 주세요.", label: "🗺️ 식당 추천" },
    { text: "따뜻한 아메리카노 한 잔이랑 조각 케이크 하나 주세요.", label: "☕ 주문하기" },
    { text: "가장 가까운 버스 정류장은 여기서 어떻게 가나요?", label: "🚌 길 찾기" },
    { text: "실례지만 사진 촬영 좀 부탁드려도 될까요?", label: "📸 사진 부턱" },
    { text: "체크아웃 시간이 지났는데 가방을 잠시 맡길 수 있을까요?", label: "🏨 호텔 요청" },
  ];

  return (
    <div className="min-h-screen bg-[#08080c] text-white flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200 relative overflow-hidden">
      
      {/* Background Ambient Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/15 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/10 blur-[120px] pointer-events-none" />

      {/* Main Glassmorphism Workspace Container */}
      <div className="z-10 w-full max-w-7xl mx-auto my-4 sm:my-8 px-4 sm:px-6 flex-1 flex flex-col">
        <div className="w-full bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[32px] sm:rounded-[40px] shadow-2xl flex flex-col overflow-hidden min-h-[85vh]">
          
          {/* Header Element */}
          <div className="px-6 sm:px-10 pt-8 sm:pt-10 pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-end border-b border-white/5 gap-4">
            <div>
              <p className="text-indigo-400 font-bold tracking-widest text-[11px] uppercase mb-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                Intelligent Neural Translation
              </p>
              <h1 className="text-2xl sm:text-4xl font-light tracking-tight">
                PolyGuide <span className="font-semibold text-indigo-300">Audio AI</span>
              </h1>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="px-3 py-1.5 bg-white/10 rounded-full border border-white/10 text-[10px] font-medium uppercase tracking-wider text-indigo-200">
                Voice Guide Active
              </div>
              <div className="px-3 py-1.5 bg-white/5 rounded-full border border-white/5 text-[10px] font-mono text-white/50">
                KST {currentTime || "00:00:00"}
              </div>
            </div>
          </div>

          {/* Main Workspace Grid */}
          <div className="p-6 sm:p-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Input Panel, Chips, History logs */}
            <section className="lg:col-span-5 flex flex-col gap-6 w-full">
              
              {/* Intelligent Input Box */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-lg relative overflow-hidden group">
                <div className="flex items-center justify-between mb-3">
                  <label htmlFor="korean-input" className="text-[10px] uppercase tracking-[0.2em] text-white/40 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                    Input (Korean)
                  </label>
                  <div className="text-[10px] text-white/30 font-mono">
                    {inputText.length}자 입력됨
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    id="korean-input"
                    rows={4}
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        handleTranslate();
                      }
                    }}
                    placeholder="번역하고자 하는 한국어 일상 표현을 입력하세요... (Ctrl + Enter로 바로 번역)"
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-400/40 rounded-xl p-4 text-sm text-white placeholder-white/30 outline-none resize-none transition-all duration-200 font-sans"
                  />
                  
                  {inputText && (
                    <button
                      onClick={() => setInputText("")}
                      className="absolute right-3 bottom-4 text-white/60 hover:text-white text-xs bg-white/10 hover:bg-white/20 border border-white/10 px-2.5 py-1 rounded transition-all focus:outline-none"
                    >
                      지우기
                    </button>
                  )}
                </div>

                {/* Error Notifications */}
                {errorMessage && (
                  <div className="mt-3 p-3 text-xs bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg flex items-start gap-2">
                    <span className="font-bold">⚠️ 오류:</span>
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Action Controls */}
                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-white/5">
                  <div className="text-[10px] text-white/40 flex items-center gap-1">
                    <CornerDownLeft className="w-3.5 h-3.5 text-white/30" />
                    지능형 구어체 번역 모델 구동
                  </div>
                  <button
                    onClick={() => handleTranslate()}
                    disabled={isTranslating || !inputText.trim()}
                    className={`px-5 py-2.5 rounded-xl font-semibold text-xs tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${
                      isTranslating 
                        ? "bg-white/5 text-white/30 cursor-not-allowed" 
                        : !inputText.trim()
                        ? "bg-white/5 text-white/30 cursor-not-allowed"
                        : "bg-indigo-500 text-white hover:bg-indigo-600 shadow-lg shadow-indigo-500/20 active:scale-98"
                    }`}
                  >
                    {isTranslating ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Generating Guiding...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-indigo-200" />
                        번역 및 음성 가이드
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Translation Clips / Situation Chips */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                <h3 className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3.5 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  유용한 소통 상황 별 예시
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {recommendChips.map((chip, index) => (
                    <button
                      key={index}
                      onClick={() => handleTranslate(chip.text)}
                      disabled={isTranslating}
                      className="p-2.5 text-left text-xs bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 rounded-xl transition-all active:scale-[0.98] focus:outline-none flex flex-col justify-between h-[68px] min-w-0"
                    >
                      <span className="text-[9px] text-indigo-300 font-semibold font-mono truncate">{chip.label}</span>
                      <span className="text-white/75 line-clamp-2 leading-relaxed text-[11px]">{chip.text}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Translation Query History logs */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] uppercase tracking-[0.2em] text-white/40 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-indigo-400" />
                    최근 번역 기록
                  </h3>
                  {history.length > 0 && (
                    <button
                      onClick={clearAllHistory}
                      className="text-[10px] text-white/40 hover:text-rose-400 flex items-center gap-1 px-1.5 py-0.5 rounded transition-all focus:outline-none"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      전체 삭제
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div className="border border-dashed border-white/10 rounded-xl py-6 px-4 text-center text-xs text-white/30">
                    번역 기록이 없거나 보관되지 않았습니다.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1">
                    {history.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => loadHistoryItem(item)}
                        className="flex justify-between items-center text-left p-2.5 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 rounded-xl transition-all focus:outline-none group/item min-w-0"
                      >
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-xs text-white/80 truncate pr-2 group-hover/item:text-indigo-300 transition-colors">
                            {item.originalText}
                          </span>
                          <span className="text-[9px] text-white/40 mt-1 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {item.timestamp}
                          </span>
                        </div>
                        <button
                          onClick={(e) => deleteHistoryItem(item.id, e)}
                          className="text-white/30 hover:text-rose-400 p-1 opacity-0 group-hover/item:opacity-100 transition-opacity"
                          title="기록에서 제거"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </button>
                    ))}
                  </div>
                )}
              </div>

            </section>

            {/* Right Column: Dynamic Answers & Multilingual Vocalizer Players */}
            <section className="lg:col-span-7 flex flex-col gap-6 w-full">
              
              <AnimatePresence mode="wait">
                {isTranslating ? (
                  /* Elegant load state with custom glass rings */
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[460px]"
                  >
                    <div className="relative w-16 h-16 mb-6">
                      <div className="absolute inset-0 border-2 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin" />
                      <div className="absolute inset-2 border-2 border-blue-500/10 border-b-blue-500 rounded-full animate-spin [animation-duration:1.5s]" />
                      <Globe className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-indigo-300 animate-pulse" />
                    </div>
                    
                    <h3 className="text-base font-bold text-white mb-2">구어체 다국어 최적화 수립 중</h3>
                    <p className="text-xs text-white/50 max-w-sm leading-relaxed mb-6">
                      원어민들의 자연스러운 감정이 담긴 발음 구조와 실사용 패턴을 수집해 정교한 음성 가이드를 설정하고 있습니다.
                    </p>

                    <div className="w-48 h-[2px] bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-400 animate-[visualWave_1.5s_infinite] w-full" />
                    </div>
                  </motion.div>
                ) : activeResult ? (
                  /* Active multilingual frosted guide displayer */
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col gap-6"
                  >
                    
                    {/* Translation 1: English (Blue Accent) */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 relative overflow-hidden group">
                      <div className="flex items-center justify-between mb-3.5">
                        <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2.5 py-0.5 rounded border border-blue-400/20 uppercase tracking-widest font-bold">
                          English Translation
                        </span>
                        
                        <button
                          onClick={() => copyText(activeResult.english, "en")}
                          className="p-1.5 hover:bg-white/10 text-white/40 hover:text-indigo-300 border border-transparent hover:border-white/10 rounded-lg transition-all focus:outline-none flex items-center gap-1.5 text-[10px] font-mono leading-none"
                        >
                          {copiedLang === "en" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedLang === "en" ? "COPIED" : "COPY TEXT"}
                        </button>
                      </div>

                      {/* Explicit representation matching the formatting template */}
                      <blockquote className="my-2 p-3.5 bg-black/25 rounded-xl text-lg relative overflow-hidden">
                        <span className="font-bold text-indigo-400/80 mr-1.5 text-base">영어:</span>
                        <span className="text-white/95 font-medium select-all">{activeResult.english}</span>
                        <span className="text-[10px] text-white/30 italic block mt-2 font-mono">(음성 포함 - 하단 재생 바로 학습하세요)</span>
                      </blockquote>

                      <div className="mt-4">
                        <AudioPlayerBar 
                          textToSpeak={activeResult.english} 
                          langCode="en-US" 
                          langLabel="영어 (English)" 
                        />
                      </div>
                    </div>

                    {/* Translation 2: Japanese (Rose Accent) */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 relative overflow-hidden group">
                      <div className="flex items-center justify-between mb-3.5">
                        <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2.5 py-0.5 rounded border border-rose-400/20 uppercase tracking-widest font-bold">
                          Japanese Translation
                        </span>
                        
                        <button
                          onClick={() => copyText(activeResult.japanese, "ja")}
                          className="p-1.5 hover:bg-white/10 text-white/40 hover:text-indigo-300 border border-transparent hover:border-white/10 rounded-lg transition-all focus:outline-none flex items-center gap-1.5 text-[10px] font-mono leading-none"
                        >
                          {copiedLang === "ja" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedLang === "ja" ? "COPIED" : "COPY TEXT"}
                        </button>
                      </div>

                      {/* Romaji helper tag */}
                      <div className="mb-3 px-3 py-1.5 bg-white/5 rounded-xl flex items-center gap-2 border border-white/5">
                        <div className="text-[9px] bg-rose-500/20 text-rose-300 font-mono px-1.5 py-0.5 rounded tracking-wider uppercase">Romaji Pronounce</div>
                        <div className="text-xs text-white/60 italic font-mono truncate">{activeResult.japaneseRomaji}</div>
                      </div>

                      {/* Explicit representation matching formatting rule */}
                      <blockquote className="my-2 p-3.5 bg-black/25 rounded-xl text-lg relative overflow-hidden">
                        <span className="font-bold text-indigo-400/80 mr-1.5 text-base">일본어:</span>
                        <span className="text-white/95 font-medium select-all">{activeResult.japanese}</span>
                        <span className="text-[10px] text-white/30 italic block mt-2 font-mono">(음성 포함 - 하단 재생 바로 학습하세요)</span>
                      </blockquote>

                      <div className="mt-4">
                        <AudioPlayerBar 
                          textToSpeak={activeResult.japanese} 
                          langCode="ja-JP" 
                          langLabel="일본어 (Japanese)" 
                        />
                      </div>
                    </div>

                    {/* Translation 3: Chinese (Amber/Gold Accent) */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 relative overflow-hidden group">
                      <div className="flex items-center justify-between mb-3.5">
                        <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest font-bold">
                          Chinese Translation
                        </span>
                        
                        <button
                          onClick={() => copyText(activeResult.chinese, "zh")}
                          className="p-1.5 hover:bg-white/10 text-white/40 hover:text-indigo-300 border border-transparent hover:border-white/10 rounded-lg transition-all focus:outline-none flex items-center gap-1.5 text-[10px] font-mono leading-none"
                        >
                          {copiedLang === "zh" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedLang === "zh" ? "COPIED" : "COPY TEXT"}
                        </button>
                      </div>

                      {/* Pinyin representation */}
                      <div className="mb-3 px-3 py-1.5 bg-white/5 rounded-xl flex items-center gap-2 border border-white/5">
                        <div className="text-[9px] bg-amber-500/20 text-amber-300 font-mono px-1.5 py-0.5 rounded tracking-wider uppercase">Pinyin Tone</div>
                        <div className="text-xs text-white/60 italic font-mono truncate">{activeResult.chinesePinyin}</div>
                      </div>

                      {/* Explicit representation matching formatting rule */}
                      <blockquote className="my-2 p-3.5 bg-black/25 rounded-xl text-lg relative overflow-hidden">
                        <span className="font-bold text-indigo-400/80 mr-1.5 text-base">중국어:</span>
                        <span className="text-white/95 font-medium select-all">{activeResult.chinese}</span>
                        <span className="text-[10px] text-white/30 italic block mt-2 font-mono">(음성 포함 - 하단 재생 바로 학습하세요)</span>
                      </blockquote>

                      <div className="mt-4">
                        <AudioPlayerBar 
                          textToSpeak={activeResult.chinese} 
                          langCode="zh-CN" 
                          langLabel="중국어 (Chinese)" 
                        />
                      </div>
                    </div>

                    {/* Combined Answers export container matching formatting requirements */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 relative">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between mb-3.5 gap-3 border-b border-white/5 pb-3">
                        <div>
                          <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold">결과 전체 제출 텍스트</h4>
                          <p className="text-[10px] text-white/30 mt-0.5">요청하신 답변 형식입니다.</p>
                        </div>

                        <button
                          onClick={() => copyText(compileFormattedOutput(activeResult), "ALL")}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all focus:outline-none ${
                            copiedAll 
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                              : "bg-indigo-500 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                          }`}
                        >
                          {copiedAll ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedAll ? "COPIED ALL!" : "COPY ALL"}
                        </button>
                      </div>

                      <pre className="p-3.5 bg-black/50 border border-white/10 rounded-xl font-mono text-[11px] text-slate-350 whitespace-pre-wrap leading-relaxed select-all">
                        {compileFormattedOutput(activeResult)}
                      </pre>
                    </div>

                  </motion.div>
                ) : (
                  /* Waiting welcome guide pane with frosted attributes */
                  <motion.div
                    key="welcome"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/5 border border-dashed border-white/10 rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[460px] relative overflow-hidden"
                  >
                    <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-5 text-indigo-300">
                      <Languages className="w-6 h-6 animate-pulse" />
                    </div>
                    
                    <h3 className="text-base font-bold text-white mb-2">실시간 다국어 번역 대기 중</h3>
                    <p className="text-xs text-white/50 max-w-sm leading-relaxed mb-6">
                      좌측 텍스트 상자에 학습하거나 소통하고 싶은 한국어 구절을 입력해 보세요. 원어민들의 세련된 일상 번역 전송문과 함께 정확한 한글 독음/번음 가이드가 즉시 출현됩니다.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full max-w-md pt-6 border-t border-white/5">
                      <div className="p-3 bg-white/5 border border-white/5 rounded-xl flex flex-col items-center">
                        <Volume2 className="w-4 h-4 text-indigo-300 mb-1" />
                        <span className="text-[10px] font-bold text-white/80">Audio 재생 바</span>
                        <span className="text-[9px] text-white/40 text-center mt-0.5">원어민 발음 재생</span>
                      </div>
                      <div className="p-3 bg-white/5 border border-white/5 rounded-xl flex flex-col items-center">
                        <ArrowUpDown className="w-4 h-4 text-indigo-300 mb-1" />
                        <span className="text-[10px] font-bold text-white/80">배속 조절</span>
                        <span className="text-[9px] text-white/40 text-center mt-0.5">0.8x - 1.5x 탑재</span>
                      </div>
                      <div className="p-3 bg-white/5 border border-white/5 rounded-xl flex flex-col items-center">
                        <MessageSquare className="w-4 h-4 text-indigo-300 mb-1" />
                        <span className="text-[10px] font-bold text-white/80">맞춤 복사</span>
                        <span className="text-[9px] text-white/40 text-center mt-0.5">메신저 전송 특화</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </section>

          </div>

          {/* Elegant Frosted Footer Info */}
          <div className="px-6 sm:px-10 py-5 bg-black/35 flex flex-col sm:flex-row justify-between items-center text-[10px] sm:text-[11px] text-white/30 uppercase tracking-[0.12em] gap-3 border-t border-white/5">
            <div className="flex space-x-6">
              <span>Auto-detect enabled</span>
              <span>Neural-Engine v4.2</span>
            </div>
            <div className="flex space-x-4">
              <span className="text-indigo-400/60 font-semibold">Privacy Secure</span>
              <span>© 2026 PolyGuide Labs</span>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
