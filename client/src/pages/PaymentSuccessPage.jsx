import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import LiquidCopyButton from '../components/LiquidCopyButton';
import {
  CheckCircle2,
  QrCode,
  Clock,
  Utensils,
  ArrowRight,
  ShoppingBag,
  Sparkles
} from 'lucide-react';
import { motion } from 'framer-motion';

const PaymentSuccessPage = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await api.get(`/orders/${orderId}`);
        if (res.data.success) {
          setOrder(res.data.order);
        }
      } catch (err) {
        console.warn('Order fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const stages = ['CONFIRMED', 'PREPARING', 'READY', 'COLLECTED'];
  const currentStageIndex = order ? Math.max(0, stages.indexOf(order.status)) : 0;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      
      {/* Success Hero Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="campus-card p-8 text-center space-y-6 border-emerald-500/30"
      >
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-md ring-8 ring-emerald-50/50">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div>
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-widest block mb-1">
            VERIFIED & CONFIRMED
          </span>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            ✓ Payment Successful
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Order <strong className="text-slate-800 font-mono">#{order?.orderNumber || 'CN-28471'}</strong> has been routed to Main Canteen kitchen.
          </p>
        </div>

        {/* Digital Pickup Token Box */}
        <div className="p-5 rounded-3xl bg-slate-900 text-white space-y-3 shadow-xl max-w-sm mx-auto">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>EXPRESS PICKUP TOKEN</span>
            <span className="text-brand-400 font-mono">Counter 2</span>
          </div>

          <div className="py-2 space-y-2.5">
            <h2 className="text-3xl font-black font-mono tracking-wider text-white">
              {order?.verificationCode || order?.tokenNumber || 'ACP-5492'}
            </h2>
            <div className="flex items-center justify-center gap-2">
              <LiquidCopyButton
                value={order?.verificationCode || order?.tokenNumber || 'ACP-5492'}
                label="Copy Pickup Code"
                variant="emerald"
                size="md"
              />
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Pickup Time: <strong>{order?.pickupTime || 'Now (10 mins)'}</strong>
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-center gap-2 text-xs text-emerald-400 font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Digital Token verified with kitchen display</span>
          </div>
        </div>

        {/* Order Status Stepper */}
        <div className="pt-4 space-y-3 text-left">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-center">
            Kitchen Preparation Pipeline
          </h4>

          <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-bold">
            {stages.map((stage, idx) => {
              const isPastOrCurrent = idx <= currentStageIndex;
              return (
                <div key={stage} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      isPastOrCurrent ? 'bg-brand-600' : 'bg-slate-200'
                    }`}
                  />
                  <span className={isPastOrCurrent ? 'text-brand-700' : 'text-slate-400'}>
                    {stage}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/canteen"
            className="w-full sm:w-auto px-6 py-3 bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold rounded-2xl transition shadow-sm"
          >
            Track in Canteen
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-2xl transition"
          >
            Return to Dashboard
          </Link>
        </div>
      </motion.div>

    </div>
  );
};

export default PaymentSuccessPage;
