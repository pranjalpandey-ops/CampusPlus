import React, { useState, useRef, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Mic, Square, Pause, Play, Trash2, AlertCircle, Volume2 } from 'lucide-react';
import ElasticVolumeSlider from './ElasticVolumeSlider';

export default function VoiceNoteRecorder({
  onAudioReady,
  title = 'Voice Announcement Note',
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const [status, setStatus] = useState('idle'); // 'idle' | 'recording' | 'paused' | 'recorded'
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(80);
  const [bars, setBars] = useState([18, 34, 24, 48, 30, 52, 26, 40, 22, 44, 32, 20]);
  const [permissionError, setPermissionError] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const animRef = useRef(null);

  const stopStreams = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopStreams();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  const startWaveformMeter = (stream) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const sample = () => {
        analyser.getByteFrequencyData(data);
        const mapped = Array.from({ length: 12 }, (_, idx) => {
          const val = data[idx % data.length] || 0;
          return Math.max(14, Math.min(100, Math.round((val / 255) * 100)));
        });
        setBars(mapped);
        animRef.current = requestAnimationFrame(sample);
      };
      animRef.current = requestAnimationFrame(sample);
    } catch {
      // Fallback animated CSS wave handled cleanly below
    }
  };

  const startRecording = async () => {
    setPermissionError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissionError('Microphone recording is unavailable in this browser. Type your announcement text instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setStatus('recorded');
        onAudioReady?.({ blob, url, durationSeconds: seconds });
        stopStreams();
      };

      recorder.start();
      setSeconds(0);
      setStatus('recording');
      startWaveformMeter(stream);

      timerRef.current = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setPermissionError('Microphone permission denied or no mic connected. Use the text fields as an accessible alternative.');
    }
  };

  const pauseOrResume = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (status === 'recording' && rec.state === 'recording') {
      rec.pause();
      clearInterval(timerRef.current);
      setStatus('paused');
    } else if (status === 'paused' && rec.state === 'paused') {
      rec.resume();
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      setStatus('recording');
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      stopStreams();
      setStatus('idle');
    }
  };

  const deleteRecording = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl('');
    setIsPlaying(false);
    setSeconds(0);
    setStatus('idle');
    onAudioReady?.(null);
  };

  const togglePlayback = () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.volume = volume / 100;
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className={`rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-4 space-y-3.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono uppercase tracking-wider text-violet-600 dark:text-violet-300 font-semibold inline-flex items-center gap-1.5">
          <Volume2 className="w-3.5 h-3.5" />
          <span>{title}</span>
        </span>
        <span className="text-xs font-mono text-[var(--body-muted)]">{fmtTime(seconds)}</span>
      </div>

      {/* Live / Preview Waveform Visualizer */}
      <div className="h-12 rounded-xl bg-slate-950/75 border border-slate-800 px-3 flex items-center justify-center gap-1.5">
        {bars.map((val, i) => {
          const activeAnimate = (status === 'recording' || isPlaying) && !prefersReducedMotion;
          return (
            <motion.span
              key={i}
              animate={{
                height: activeAnimate
                  ? `${Math.max(18, Math.min(92, val))}%`
                  : status === 'recorded'
                  ? '45%'
                  : '20%',
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className={`w-1.5 rounded-full ${
                status === 'recording'
                  ? 'bg-gradient-to-t from-violet-500 to-cyan-400'
                  : isPlaying
                  ? 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                  : 'bg-slate-600'
              }`}
            />
          );
        })}
      </div>

      {permissionError && (
        <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{permissionError}</span>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {status === 'idle' && (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Record Voice Note</span>
          </button>
        )}

        {(status === 'recording' || status === 'paused') && (
          <>
            <button
              type="button"
              onClick={pauseOrResume}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              {status === 'recording' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{status === 'recording' ? 'Pause' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop & Preview</span>
            </button>
          </>
        )}

        {status === 'recorded' && audioUrl && (
          <div className="w-full space-y-3">
            <audio
              ref={audioRef}
              src={audioUrl}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlayback}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause Preview' : 'Play Preview'}</span>
              </button>
              <button
                type="button"
                onClick={deleteRecording}
                aria-label="Delete voice note"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25 text-xs font-semibold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>

            <ElasticVolumeSlider
              label="Preview Volume"
              value={volume}
              onChange={setVolume}
              accent="violet"
            />
          </div>
        )}
      </div>
    </div>
  );
}
