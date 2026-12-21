import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Share2, Link2, MessageCircle, Send, Check, X } from 'lucide-react';

export default function ShareBloomButton({
  title = 'Check this out on Campus+',
  text = '',
  url,
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrapRef = useRef(null);

  const shareUrl =
    url || (typeof window !== 'undefined' ? window.location.href : 'https://campusplus.edu');

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1200);
    } catch {
      setOpen(false);
    }
  };

  const handleWhatsApp = (e) => {
    e.stopPropagation();
    const message = encodeURIComponent(`${title}${text ? ` — ${text}` : ''}\n${shareUrl}`);
    window.open(`https://wa.me/?text=${message}`, '_blank', 'noopener,noreferrer');
    setOpen(false);
  };

  const handleNativeShare = async (e) => {
    e.stopPropagation();
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
      } catch {
        // User cancelled
      }
    }
    setOpen(false);
  };

  const petals = [
    {
      id: 'copy',
      label: copied ? 'Copied!' : 'Copy Link',
      icon: copied ? Check : Link2,
      onClick: handleCopy,
      color: 'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-400/50',
      offset: { x: -48, y: -48 },
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: MessageCircle,
      onClick: handleWhatsApp,
      color: 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50',
      offset: { x: 4, y: -58 },
    },
    ...(typeof navigator !== 'undefined' && typeof navigator.share === 'function'
      ? [
          {
            id: 'native',
            label: 'Share',
            icon: Send,
            onClick: handleNativeShare,
            color: 'bg-violet-600 hover:bg-violet-500 text-white border-violet-400/50',
            offset: { x: 54, y: -42 },
          },
        ]
      : []),
  ];

  return (
    <div ref={wrapRef} className={`relative inline-flex items-center ${className}`}>
      <motion.button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        aria-expanded={open}
        aria-label={`Share ${title}`}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/15 border border-violet-500/35 text-violet-700 dark:text-violet-300 hover:bg-violet-500/25 text-xs font-semibold transition cursor-pointer"
      >
        {open ? <X className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
        <span>Share</span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <div className="absolute bottom-full right-0 mb-2 flex items-center gap-1.5 z-40 p-1.5 rounded-2xl bg-[#0B1328]/95 border border-slate-700/80 shadow-2xl backdrop-blur-xl">
            {petals.map((petal, idx) => {
              const Icon = petal.icon;
              return (
                <motion.button
                  key={petal.id}
                  type="button"
                  onClick={petal.onClick}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, scale: 0.5, y: 10 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.6, y: 8 }}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 22,
                    delay: idx * 0.045,
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border shadow-md whitespace-nowrap cursor-pointer ${petal.color}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{petal.label}</span>
                </motion.button>
              );
            })}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
