import { useState, useEffect, useRef } from "react";
import { Play, Pause, Square, Volume2, RotateCcw } from "lucide-react";
import { PlaybackState } from "../types";

interface AudioPlayerBarProps {
  textToSpeak: string;
  langCode: "en-US" | "ja-JP" | "zh-CN";
  langLabel: string;
}

export default function AudioPlayerBar({ textToSpeak, langCode, langLabel }: AudioPlayerBarProps) {
  const [playback, setPlayback] = useState<PlaybackState>({
    isPlaying: false,
    isPaused: false,
    progress: 0,
    duration: 3, // estimated default
    currentTime: 0,
    rate: 1.0,
  });

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastTickTimeRef = useRef<number>(0);

  // Read available system voices
  useEffect(() => {
    const loadVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      setVoices(allVoices);

      // Find the best voice for this language
      const match = allVoices.find(v => 
        v.lang.toLowerCase().includes(langCode.toLowerCase().split("-")[0])
      );
      if (match) setSelectedVoice(match);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [langCode]);

  // Estimate duration based on text speed benchmarks
  const estimateDuration = (text: string, rate: number): number => {
    if (!text) return 1;
    let duration = 0.5; // base padding

    if (langCode === "en-US") {
      const words = text.split(/\s+/).filter(Boolean).length;
      // standard reading speed: 130 words per minute (2.16 words/sec)
      duration += words / (2.2 * rate);
    } else {
      // standard Japanese/Chinese character reading speed: 250 characters per minute (4.16 chars/sec)
      const chars = text.length;
      duration += chars / (4.2 * rate);
    }
    return Math.max(1.5, parseFloat(duration.toFixed(1)));
  };

  // Safe SpeechSynthesis stop on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const startSpeech = () => {
    // End any current speech in the browser first to prevent lockups
    window.speechSynthesis.cancel();
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    const duration = estimateDuration(textToSpeak, playback.rate);
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = langCode;
    utterance.rate = playback.rate;
    utterance.pitch = 1.0;

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onend = () => {
      handleSpeechCompleted();
    };

    utterance.onerror = (e) => {
      console.warn("Speech synthesis issue:", e);
      // Fallback complete to not get stuck
      handleSpeechCompleted();
    };

    utteranceRef.current = utterance;
    
    // Set state
    setPlayback(prev => ({
      ...prev,
      isPlaying: true,
      isPaused: false,
      duration: duration,
      currentTime: 0,
      progress: 0,
    }));

    lastTickTimeRef.current = Date.now();
    window.speechSynthesis.speak(utterance);

    // Active timer progress simulation
    const interval = 100; // tick every 100ms
    timerRef.current = window.setInterval(() => {
      setPlayback(prev => {
        if (prev.isPaused) return prev;
        
        const now = Date.now();
        const delta = (now - lastTickTimeRef.current) / 1000;
        lastTickTimeRef.current = now;

        const nextTime = Math.min(prev.currentTime + delta, prev.duration);
        const nextProgress = (nextTime / prev.duration) * 100;

        // If we reached estimated duration but speech is still going on, stay at 98% until trigger complete
        if (nextTime >= prev.duration) {
          return {
            ...prev,
            currentTime: prev.duration,
            progress: 99,
          };
        }

        return {
          ...prev,
          currentTime: parseFloat(nextTime.toFixed(2)),
          progress: parseFloat(nextProgress.toFixed(1)),
        };
      });
    }, interval);
  };

  const handleSpeechCompleted = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlayback(prev => ({
      ...prev,
      isPlaying: false,
      isPaused: false,
      progress: 100,
      currentTime: prev.duration,
    }));
  };

  const pauseSpeech = () => {
    if (playback.isPlaying && !playback.isPaused) {
      window.speechSynthesis.pause();
      setPlayback(prev => ({ ...prev, isPaused: true }));
    }
  };

  const resumeSpeech = () => {
    if (playback.isPlaying && playback.isPaused) {
      window.speechSynthesis.resume();
      lastTickTimeRef.current = Date.now();
      setPlayback(prev => ({ ...prev, isPaused: false }));
    }
  };

  const stopSpeech = () => {
    window.speechSynthesis.cancel();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlayback(prev => ({
      ...prev,
      isPlaying: false,
      isPaused: false,
      progress: 0,
      currentTime: 0,
    }));
  };

  const togglePlay = () => {
    if (!playback.isPlaying) {
      startSpeech();
    } else if (playback.isPaused) {
      resumeSpeech();
    } else {
      pauseSpeech();
    }
  };

  const handleRateChange = (newRate: number) => {
    setPlayback(prev => {
      const active = prev.isPlaying;
      const nextDuration = estimateDuration(textToSpeak, newRate);
      
      // If currently playing, we must stop and restart with the new rate
      setTimeout(() => {
        if (active) {
          // Restart with new rate
          window.speechSynthesis.cancel();
          if (timerRef.current) clearInterval(timerRef.current);
          
          const utterance = new SpeechSynthesisUtterance(textToSpeak);
          utterance.lang = langCode;
          utterance.rate = newRate;
          if (selectedVoice) utterance.voice = selectedVoice;
          utterance.onend = handleSpeechCompleted;
          utterance.onerror = handleSpeechCompleted;
          utteranceRef.current = utterance;
          
          lastTickTimeRef.current = Date.now();
          window.speechSynthesis.speak(utterance);

          timerRef.current = window.setInterval(() => {
            setPlayback(p => {
              if (p.isPaused) return p;
              const now = Date.now();
              const delta = (now - lastTickTimeRef.current) / 1000;
              lastTickTimeRef.current = now;
              const nextT = Math.min(p.currentTime + delta, p.duration);
              const nextP = (nextT / p.duration) * 100;
              if (nextT >= p.duration) {
                return { ...p, currentTime: p.duration, progress: 99 };
              }
              return { ...p, currentTime: parseFloat(nextT.toFixed(2)), progress: parseFloat(nextP.toFixed(1)) };
            });
          }, 100);
        }
      }, 50);

      return {
        ...prev,
        rate: newRate,
        duration: nextDuration,
        progress: prev.isPlaying ? (prev.currentTime / nextDuration) * 100 : 0
      };
    });
  };

  // Format time (e.g. 1.2 -> "00:01")
  const formatTime = (secs: number) => {
    const min = Math.floor(secs / 60);
    const sec = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${min.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}.${ms}`;
  };

  const speeds = [0.8, 1.0, 1.2, 1.5];

  return (
    <div className="glass-card rounded-2xl p-4.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 select-none relative overflow-hidden">
      
      {/* Play/Pause/Stop Deck */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={togglePlay}
          id={`play-btn-${langLabel}`}
          className={`flex items-center justify-center w-11 h-11 rounded-full transition-all duration-300 transform active:scale-95 focus:outline-none ${
            playback.isPlaying && !playback.isPaused
              ? "bg-indigo-500 hover:bg-indigo-600 shadow-[0_0_15px_rgba(99,102,241,0.5)] text-white"
              : "bg-white/10 border border-white/20 hover:bg-white/20 hover:border-white/30 text-white"
          }`}
          title={playback.isPlaying && !playback.isPaused ? "일시정지" : "음성 듣기"}
        >
          {playback.isPlaying && !playback.isPaused ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-0.5 text-indigo-300" />
          )}
        </button>

        <button
          onClick={stopSpeech}
          disabled={!playback.isPlaying && playback.progress === 0}
          className="flex items-center justify-center w-9 h-9 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/15 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          title="재생 정지"
        >
          <Square className="w-4 h-4 fill-current" />
        </button>
      </div>

      {/* Progress Track and Info */}
      <div className="flex-1 flex flex-col justify-center gap-1.5 min-w-0">
        <div className="flex justify-between items-center text-xs font-mono text-white/50">
          <span className="flex items-center gap-1.5 font-sans font-medium text-white/80">
            <Volume2 className="w-3.5 h-3.5 text-indigo-300 animate-pulse" />
            {langLabel} <span className="text-indigo-200 font-bold">{playback.rate.toFixed(1)}x</span>
          </span>
          <span>
            {formatTime(playback.currentTime)} / {formatTime(playback.duration)}
          </span>
        </div>

        {/* Progress Track Bar */}
        <div className="relative w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="absolute top-0 left-0 bottom-0 bg-indigo-400 transition-all duration-100 ease-linear rounded-full"
            style={{ width: `${playback.progress}%` }}
          />
        </div>
      </div>

      {/* Audio Wave Visualizer & Speed Panel */}
      <div className="flex items-center justify-between md:justify-end gap-4 border-t border-white/5 md:border-0 pt-3 md:pt-0 shrink-0">
        {/* Playback speed selector */}
        <div className="flex items-center gap-1">
          {speeds.map((s) => (
            <button
              key={s}
              onClick={() => handleRateChange(s)}
              className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg transition-all duration-200 ${
                playback.rate === s
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                  : "bg-white/5 text-white/40 border border-transparent hover:bg-white/10 hover:text-white/80"
              }`}
            >
              {s.toFixed(1)}x
            </button>
          ))}
        </div>

        {/* Dynamic visual bars */}
        <div className="flex items-end gap-[3px] h-6 w-12 px-1 justify-center shrink-0">
          <div
            className={`w-[3px] bg-indigo-400/80 rounded-t-sm ${
              playback.isPlaying && !playback.isPaused ? "animate-wave-medium h-4" : "h-[4px]"
            }`}
          />
          <div
            className={`w-[3px] bg-indigo-300/80 rounded-t-sm ${
              playback.isPlaying && !playback.isPaused ? "animate-wave-fast h-5" : "h-[4px]"
            }`}
          />
          <div
            className={`w-[3px] bg-indigo-200/80 rounded-t-sm ${
              playback.isPlaying && !playback.isPaused ? "animate-wave-slow h-3" : "h-[4px]"
            }`}
          />
          <div
            className={`w-[3px] bg-indigo-300/80 rounded-t-sm ${
              playback.isPlaying && !playback.isPaused ? "animate-wave-fast h-5" : "h-[4px]"
            }`}
          />
          <div
            className={`w-[3px] bg-indigo-400/80 rounded-t-sm ${
              playback.isPlaying && !playback.isPaused ? "animate-wave-medium h-4" : "h-[4px]"
            }`}
          />
        </div>
      </div>

    </div>
  );
}
