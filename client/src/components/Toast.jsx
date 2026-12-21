import React from 'react';
import { useNotifications } from '../context/NotificationContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Toast = () => {
  const { toasts } = useNotifications();

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            style={
              toast.type === 'success'
                ? {
                    backgroundColor: 'var(--role-sidebar)',
                    borderColor: 'var(--role-accent)',
                    color: '#FFFFFF',
                  }
                : undefined
            }
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium ${
              toast.type === 'success'
                ? ''
                : toast.type === 'error'
                ? 'bg-rose-900/95 text-white border-rose-500/40'
                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] shadow-slate-900/10'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--role-accent)' }} />}
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-300 shrink-0" />}
            {toast.type === 'info' && <Info className="w-5 h-5 shrink-0" style={{ color: 'var(--role-primary)' }} />}
            <span>{toast.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default Toast;
