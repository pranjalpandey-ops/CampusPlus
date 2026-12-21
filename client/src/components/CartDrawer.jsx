import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import {
  X,
  Trash2,
  Clock,
  ShieldCheck,
  Zap,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CartStepper from './CartStepper';
import AnimatedCounter from './AnimatedCounter';

const CartDrawer = () => {
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    pickupTime,
    setPickupTime,
    subtotal,
    totalAmount,
  } = useCart();

  const navigate = useNavigate();

  const pickupWindows = [
    { label: 'Now', sub: '10 mins' },
    { label: '4:30 PM', sub: 'Post-Lecture' },
    { label: '5:00 PM', sub: 'Tea Break' },
  ];

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden overlay-themed">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-xs transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col justify-between"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-tight">
                      Your Campus Cart
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">
                        Active Token ACP-5492
                      </span>
                      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                      <span className="text-[10px] font-bold text-brand-600">
                        Express Canteen Line
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-500 hover:text-slate-900 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {cartItems.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-6">
                    <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">Your cart is empty</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                      Explore freshly baked pizzas, burger stacks, and cold brews!
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Item Cards */}
                    <div className="space-y-3">
                      {cartItems.map((item) => (
                        <div
                          key={item._id}
                          className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/70 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={item.image || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=200'}
                              alt={item.name}
                              className="w-12 h-12 rounded-xl object-cover ring-1 ring-slate-200"
                            />
                            <div>
                              <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                              <p className="text-xs font-bold text-brand-600 mt-0.5">
                                ₹{item.price} <span className="text-[11px] font-normal text-slate-500">× {item.quantity}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <CartStepper
                              compact
                              value={item.quantity}
                              min={0}
                              max={item.availableQuantity ?? item.availableStock ?? 20}
                              onDecrement={() => updateQuantity(item._id, item.quantity - 1)}
                              onIncrement={() => updateQuantity(item._id, item.quantity + 1)}
                              accent="orange"
                            />

                            <button
                              onClick={() => removeFromCart(item._id)}
                              className="p-1.5 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Express Pickup Window Selector */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <Clock className="w-3.5 h-3.5 text-brand-600" />
                        <span>Select Express Pickup Window</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {pickupWindows.map((slot) => {
                          const slotText = `${slot.label} (${slot.sub})`;
                          const isSelected = pickupTime.startsWith(slot.label);
                          return (
                            <button
                              key={slot.label}
                              type="button"
                              onClick={() => setPickupTime(slotText)}
                              className={`p-2 rounded-xl text-center border text-xs transition flex flex-col items-center justify-center ${
                                isSelected
                                  ? 'bg-[#111827] text-white border-slate-900 shadow-sm'
                                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              <span className="font-bold">{slot.label}</span>
                              <span className={`text-[10px] ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                                {slot.sub}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Verified Kitchen Badges */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Verified Kitchen</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                        <span>Instant Token Generation</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Price Calculation & Checkout Footer */}
              {cartItems.length > 0 && (
                <div className="p-5 border-t border-slate-100 bg-slate-50/80 space-y-3">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-semibold text-slate-900">₹{subtotal}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Campus Tax / Tray Levy</span>
                      <span className="text-emerald-600 font-semibold">₹0 (Waived)</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200/80 flex justify-between items-center text-sm font-extrabold text-slate-900">
                      <span>Total Payable</span>
                      <span className="text-lg text-orange-500 font-mono">
                        ₹<AnimatedCounter value={totalAmount} duration={280} />
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleProceedToCheckout}
                    className="w-full py-3 bg-[#111827] hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-slate-900/10 group"
                  >
                    <span>Proceed to Checkout (₹{totalAmount})</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <p className="text-[10px] text-center text-slate-400 font-medium">
                    🔒 Secure Razorpay &amp; UPI Checkout
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CartDrawer;
