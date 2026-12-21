import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../services/api';
import SlideToPay from '../components/SlideToPay';
import {
  ShieldCheck,
  CreditCard,
  Clock,
  ShoppingBag,
  CheckCircle2,
  Lock,
  ArrowRight,
  AlertCircle,
  Sparkles,
  QrCode
} from 'lucide-react';
import confetti from 'canvas-confetti';

const CheckoutPage = () => {
  const {
    cartItems,
    pickupTime,
    subtotal,
    totalAmount,
    clearCart,
  } = useCart();

  const { user } = useAuth();
  const { addToast } = useNotifications();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState('razorpay'); // 'razorpay' | 'meal_credits'
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const idempotencyKeyRef = useRef(`ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  if (cartItems.length === 0) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Your cart is empty</h2>
        <p className="text-xs text-slate-500">Please select food items from the canteen before checkout.</p>
        <button
          onClick={() => navigate('/canteen')}
          className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold"
        >
          Return to Canteen
        </button>
      </div>
    );
  }

  const handleRazorpayPayment = async () => {
    if (processing) return;
    setProcessing(true);
    setErrorMsg('');

    try {
      // Step 1: Create backend order with PENDING status + idempotencyKey
      const orderRes = await api.post('/orders', {
        items: cartItems,
        pickupTime,
        voucherCode: '',
        canteenName: 'Main Canteen',
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (!orderRes.data.success) {
        throw new Error(orderRes.data.message || 'Failed to create order');
      }

      const createdOrder = orderRes.data.order;

      // Step 2: Create Razorpay order on backend
      const paymentOrderRes = await api.post('/payments/create-order', {
        orderId: createdOrder._id,
      });

      if (!paymentOrderRes.data.success) {
        throw new Error(paymentOrderRes.data.message || 'Payment initialization failed');
      }

      const { razorpayOrder, keyId } = paymentOrderRes.data;

      // Check if standard Razorpay SDK is loaded on window
      if (window.Razorpay && !keyId.includes('rzp_test_campusplus2026')) {
        const options = {
          key: keyId,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          name: 'Campus+ Canteen Dining',
          description: `Order #${createdOrder.orderNumber}`,
          order_id: razorpayOrder.id,
          handler: async (response) => {
            try {
              // Step 3: Backend signature verification
              const verifyRes = await api.post('/payments/verify', {
                orderId: createdOrder._id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });

              if (verifyRes.data.success) {
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
                clearCart();
                navigate(`/payment-success/${createdOrder._id}`);
              }
            } catch (err) {
              setErrorMsg('Payment verification failed on server signature check.');
              addToast('Payment signature verification failed.', 'error');
            }
          },
          prefill: {
            name: user?.name || 'Aarav Patel',
            email: user?.email || 'aarav.patel@campusplus.edu',
            contact: user?.phone || '+919876543210',
          },
          theme: {
            color: '#6366F1',
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
        setProcessing(false);
      } else {
        // High-Fidelity Test Mode / Sandbox Gateway Flow
        setTimeout(async () => {
          try {
            const mockPaymentId = `pay_test_${Math.floor(100000 + Math.random() * 900000)}`;
            const verifyRes = await api.post('/payments/verify', {
              orderId: createdOrder._id,
              razorpayOrderId: razorpayOrder.id,
              razorpayPaymentId: mockPaymentId,
              razorpaySignature: 'valid_test_signature_campusplus',
            });

            if (verifyRes.data.success) {
              confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
              clearCart();
              navigate(`/payment-success/${createdOrder._id}`);
            }
          } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Payment verification failed');
            setProcessing(false);
          }
        }, 1200);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.message || 'Payment failed');
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Title */}
      <div>
        <span className="text-[11px] font-bold text-brand-700 uppercase tracking-wider block mb-1">
          SECURE CHECKOUT
        </span>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          Confirm Canteen Order & Payment
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Safe online payment · You'll receive your 6-digit pickup code right after paying.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Left 7 cols: Order items review & pickup */}
        <div className="md:col-span-7 space-y-6">
          {/* Items card */}
          <div className="campus-card p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Order Items ({cartItems.length})</h3>
              <span className="text-xs font-bold text-brand-600 font-mono">Main Canteen</span>
            </div>

            <div className="space-y-3 divide-y divide-slate-100">
              {cartItems.map((item) => (
                <div key={item._id} className="pt-3 first:pt-0 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-10 h-10 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                      <span className="text-[11px] text-slate-500">Qty: {item.quantity} × ₹{item.price}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-900 font-mono">
                    ₹{item.price * item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pickup Window Card */}
          <div className="campus-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Clock className="w-4 h-4 text-brand-600" />
              <span>Express Pickup Schedule</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Selected Window:</span>
                <span className="font-bold text-slate-900">{pickupTime}</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
                Express Line
              </span>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Payment & Price breakdown */}
        <div className="md:col-span-5 space-y-5">
          <div className="campus-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
              Payment Summary
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tray Levy / Service Fee</span>
                <span className="text-emerald-600 font-semibold">₹0 (Waived)</span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm font-black text-slate-900">
                <span>Total Amount</span>
                <span className="text-xl text-brand-600 font-mono">₹{totalAmount}</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="pt-2 space-y-2">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Select Gateway
              </label>

              <div
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                  paymentMethod === 'razorpay'
                    ? 'bg-brand-50/70 border-brand-500 ring-2 ring-brand-500/20'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-4 h-4 text-brand-600" />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Razorpay Test Gateway</span>
                    <span className="text-[10px] text-slate-500">UPI / Cards / NetBanking / Wallets</span>
                  </div>
                </div>
                {paymentMethod === 'razorpay' && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
              </div>
            </div>

            <SlideToPay
              amount={totalAmount}
              processing={processing}
              onTriggerPayment={handleRazorpayPayment}
              className="pt-1"
            />

            <div className="text-[10px] text-center text-slate-400 font-medium space-y-1">
              <p>🔒 256-Bit SSL Encryption • HMAC-SHA256 Server Signature</p>
              <p>Payment never marked success without verified server receipt.</p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default CheckoutPage;
