import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  User,
  DollarSign,
  Sparkles,
  ArrowRight,
  Clock,
  Check
} from 'lucide-react';

const OrderVerificationPage = () => {
  const { user } = useAuth();
  const canteenId = user?.canteenId;

  const [codeInput, setCodeInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [verifiedOrder, setVerifiedOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!codeInput.trim()) return;

    try {
      setVerifying(true);
      setErrorMsg('');
      setSuccessMsg('');
      setVerifiedOrder(null);

      const res = await api.post('/orders/verify-code', {
        verificationCode: codeInput.trim(),
        canteenId,
      });

      if (res.data.success) {
        setVerifiedOrder(res.data.order);
        setSuccessMsg(res.data.message);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Invalid verification code or order does not belong to this canteen.');
      if (err.response?.data?.order) {
        setVerifiedOrder(err.response.data.order);
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleMarkCollected = async () => {
    if (!verifiedOrder) return;
    try {
      setCollecting(true);
      const res = await api.post('/orders/collect-verified', {
        orderId: verifiedOrder._id,
      });

      if (res.data.success) {
        setSuccessMsg(`Order #${verifiedOrder.orderNumber} successfully marked as COLLECTED! Verification code closed.`);
        setVerifiedOrder(res.data.order);
        setCodeInput('');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to complete hand-over');
    } finally {
      setCollecting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/20 text-orange-300 text-xs font-bold uppercase mb-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          Order Pickup Counter
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Secure Order Verification
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Validate customer identity by entering their 6-digit order verification code before handing over the meal.
        </p>
      </div>

      {/* Code Input Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              Enter 6-Digit Order Verification Code
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                maxLength={6}
                autoFocus
                placeholder="e.g. 583921"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                className="flex-1 bg-slate-950 border border-slate-700/80 rounded-2xl px-5 py-3.5 text-xl font-mono font-black text-orange-400 placeholder:text-slate-700 focus:outline-none focus:border-orange-500 tracking-widest text-center sm:text-left"
              />
              <button
                type="submit"
                disabled={verifying || codeInput.length < 4}
                className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-slate-950 font-black px-8 py-3.5 rounded-2xl transition-all shadow-xl shadow-orange-950/30 flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>{verifying ? 'Validating...' : 'Verify Code'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Feedback alerts */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/30 text-rose-200 flex items-start gap-3 text-xs">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Verification Error</strong>
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-200 flex items-start gap-3 text-xs">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Authentication Confirmed</strong>
              <span>{successMsg}</span>
            </div>
          </div>
        )}
      </div>

      {/* Verified Order Details Card */}
      {verifiedOrder && (
        <div className="bg-slate-900/80 border border-orange-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 animate-in fade-in">
          <div className="flex items-start justify-between pb-4 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Validated Order</span>
              <h3 className="text-xl font-black text-white">{verifiedOrder.orderNumber}</h3>
              <p className="text-xs font-mono text-slate-400 mt-0.5">Txn ID: {verifiedOrder.transactionId}</p>
            </div>

            <div className="text-right">
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-black uppercase ${
                  verifiedOrder.verificationStatus === 'USED'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                Code: {verifiedOrder.verificationStatus}
              </span>
              <div className="text-xs text-slate-400 mt-1 font-mono">Status: {verifiedOrder.status}</div>
            </div>
          </div>

          {/* Student Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950/80 p-4 rounded-2xl border border-slate-800 text-xs">
            <div>
              <span className="text-slate-500 block">Student Customer</span>
              <span className="font-bold text-white text-sm">{verifiedOrder.user?.name || 'Aarav Patel'}</span>
              <span className="block text-slate-400 font-mono mt-0.5">{verifiedOrder.user?.enrollmentNo}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Contact / Branch</span>
              <span className="text-slate-300">{verifiedOrder.user?.branch || 'Computer Science'}</span>
              <span className="block text-slate-400 font-mono mt-0.5">{verifiedOrder.user?.phone}</span>
            </div>
          </div>

          {/* Items List */}
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Ordered Dishes</span>
            <div className="space-y-2">
              {verifiedOrder.items?.map((it, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs">
                  <span className="font-bold text-slate-200">
                    <span className="text-orange-400 font-mono font-bold mr-2">{it.quantity} ×</span>
                    {it.name}
                  </span>
                  <span className="font-mono text-emerald-400 font-bold">₹{it.price * it.quantity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Total & Action */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Settled Amount</span>
              <span className="text-2xl font-black text-emerald-400 font-mono">₹{verifiedOrder.totalAmount}</span>
              <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                PAID VIA UPI
              </span>
            </div>

            {verifiedOrder.verificationStatus !== 'USED' ? (
              <button
                onClick={handleMarkCollected}
                disabled={collecting}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-black px-8 py-3.5 rounded-2xl transition-all shadow-xl shadow-emerald-950/40 flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
              >
                <Check className="w-5 h-5" />
                <span>{collecting ? 'Handing Over...' : 'Mark As Collected (Hand Over)'}</span>
              </button>
            ) : (
              <div className="px-4 py-2 bg-slate-800 text-slate-400 rounded-xl text-xs font-bold">
                Order Handed Over & Code Marked as Used ✓
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderVerificationPage;
