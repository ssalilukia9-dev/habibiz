import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import {
  MOBILE_MONEY_PROVIDERS,
  MarketplaceOrderRecord,
  SellerPayoutDetails,
  cancelMarketplaceOrder,
  hasAnyPayoutMethod,
  saveSellerPayout,
  sellerConfirmOrderDelivered,
  sellerConfirmPaymentCompleted,
  toOrderTimeMs,
  updateOrderStatusBySeller,
} from '../services/marketOrdersService.ts';
import { useMarketCurrency } from '../services/currencyService.ts';
import { notificationService } from '../services/notificationService';

interface SellerOrderDrawerProps {
  order: MarketplaceOrderRecord | null;
  uid: string;
  sellerPayout: SellerPayoutDetails | null;
  onPayoutSaved: (payout: SellerPayoutDetails) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const SellerOrderDrawer: React.FC<SellerOrderDrawerProps> = ({
  order,
  uid,
  sellerPayout,
  onPayoutSaved,
  onClose,
  onNotify,
}) => {
  const { format, isUsd, formatUsdRef } = useMarketCurrency();
  const [carrier, setCarrier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showPayoutPrompt, setShowPayoutPrompt] = useState(false);
  const [inlinePayout, setInlinePayout] = useState<SellerPayoutDetails>({
    paymentLink: '',
    mobileMoneyProvider: MOBILE_MONEY_PROVIDERS[0],
    mobileMoneyNumber: '',
    otherPaymentDetails: '',
  });

  useEffect(() => {
    if (!order) return;
    setCarrier(order.carrier || '');
    setTrackingNumber(order.trackingNumber || '');
    setEstimatedDelivery(order.estimatedDelivery || '');
    setShowCancelConfirm(false);
    setCancelReason('');
    setShowPayoutPrompt(false);
    if (sellerPayout) {
      setInlinePayout({
        paymentLink: sellerPayout.paymentLink || '',
        mobileMoneyProvider: sellerPayout.mobileMoneyProvider || MOBILE_MONEY_PROVIDERS[0],
        mobileMoneyNumber: sellerPayout.mobileMoneyNumber || '',
        otherPaymentDetails: sellerPayout.otherPaymentDetails || '',
      });
    }
  }, [order?.orderId, sellerPayout]);

  useEffect(() => {
    if (!order) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [order, busy, onClose]);

  if (!order) return null;

  const bothConfirmed = Boolean(order.buyerConfirmedReceived && order.sellerConfirmedDelivered);
  const cleanPhone = (order.buyerPhone || '').replace(/[^\d]/g, '');
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
        `Assalamu Alaikum ${order.buyerName || 'Customer'}, regarding your Habibi Shop Order #${order.orderId.slice(-8).toUpperCase()}:`
      )}`
    : null;

  const orderDateMs = toOrderTimeMs(order.createdAt);
  const orderDateStr = orderDateMs
    ? new Date(orderDateMs).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const handleCopyRef = async () => {
    if (!order.paymentReference) return;
    try {
      await navigator.clipboard.writeText(order.paymentReference);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      onNotify('Select the reference text to copy manually.');
    }
  };

  const handleMarkProcessing = async () => {
    setBusy(true);
    try {
      await updateOrderStatusBySeller(uid, order, { status: 'processing' });
      void notificationService.dispatchBuyerOrderUpdateNotification({
        buyerId: order.buyerId,
        sellerId: uid,
        orderId: order.orderId,
        title: `Order #${order.orderId.slice(-6).toUpperCase()} Preparing`,
        body: 'The seller is preparing your order. Tap to track progress.',
      });
      onNotify(`Order #${order.orderId.slice(-6).toUpperCase()} marked as preparing.`);
    } catch {
      onNotify('Could not update order status.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTrackingShipped = async () => {
    setBusy(true);
    try {
      await updateOrderStatusBySeller(uid, order, {
        status: 'shipped',
        carrier,
        trackingNumber,
        estimatedDelivery,
      });
      void notificationService.dispatchBuyerOrderUpdateNotification({
        buyerId: order.buyerId,
        sellerId: uid,
        orderId: order.orderId,
        title: `Order #${order.orderId.slice(-6).toUpperCase()} Shipped`,
        body: `Your package is on the way${trackingNumber ? ` (Tracking: ${trackingNumber})` : ''}.`,
      });
      onNotify(`Tracking saved & order #${order.orderId.slice(-6).toUpperCase()} marked shipped.`);
    } catch {
      onNotify('Could not save tracking details.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelivered = async (overridePayout?: SellerPayoutDetails) => {
    const payout = overridePayout || sellerPayout;
    if (!hasAnyPayoutMethod(payout)) {
      setShowPayoutPrompt(true);
      return;
    }
    setBusy(true);
    try {
      if (overridePayout) {
        const saved = await saveSellerPayout(uid, overridePayout);
        onPayoutSaved(saved);
      }
      await sellerConfirmOrderDelivered(uid, order, payout!);
      setShowPayoutPrompt(false);
      void notificationService.dispatchBuyerOrderUpdateNotification({
        buyerId: order.buyerId,
        sellerId: uid,
        orderId: order.orderId,
        title: `Delivery Confirmed · #${order.orderId.slice(-6).toUpperCase()}`,
        body: order.buyerConfirmedReceived
          ? 'Both sides confirmed delivery. Payment instructions are now unlocked.'
          : 'Seller confirmed delivery. Please confirm receipt once your package arrives.',
      });
      onNotify(
        order.buyerConfirmedReceived
          ? 'Delivery confirmed by both parties. Payment details are now unlocked for the buyer.'
          : 'Delivery confirmed. Waiting for buyer confirmation to unlock payment.'
      );
    } catch {
      onNotify('Could not confirm delivery right now.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompletePayment = async () => {
    setBusy(true);
    try {
      await sellerConfirmPaymentCompleted(uid, order);
      void notificationService.dispatchBuyerOrderUpdateNotification({
        buyerId: order.buyerId,
        sellerId: uid,
        orderId: order.orderId,
        title: `Order Completed · #${order.orderId.slice(-6).toUpperCase()}`,
        body: 'The seller confirmed your payment and completed the order. JazakAllahu Khayran!',
      });
      onNotify(`Order #${order.orderId.slice(-6).toUpperCase()} completed.`);
      onClose();
    } catch {
      onNotify('Could not complete this order right now.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOrder = async () => {
    setBusy(true);
    try {
      await cancelMarketplaceOrder(uid, order);
      const shortCode = order.orderId.slice(-6).toUpperCase();
      const reasonText = cancelReason.trim();
      void notificationService.dispatchBuyerOrderUpdateNotification({
        buyerId: order.buyerId,
        sellerId: uid,
        orderId: order.orderId,
        eventType: 'order_cancelled',
        title: `Order #${shortCode} Cancelled`,
        body: reasonText
          ? `The seller cancelled your order: ${reasonText}`
          : 'The seller cancelled your order. Contact the seller if you have questions.',
      });
      onNotify(`Order #${shortCode} cancelled.`);
      setShowCancelConfirm(false);
      setCancelReason('');
      onClose();
    } catch {
      onNotify('Could not cancel this order right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10040] bg-black/65 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${order.orderId.slice(-8).toUpperCase()} details`}
      onClick={() => !busy && onClose()}
    >
      <aside
        className="w-full max-w-lg h-full bg-brand-sidebar border-l border-brand-border shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-brand-border flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="font-mono text-sm font-bold text-app-text tabular-nums">
              Order #{order.orderId.slice(-8).toUpperCase()}
            </p>
            <p className="text-xs text-app-text-dim mt-0.5">
              {orderDateStr} · Status: {order.status.replace(/_/g, ' ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close order drawer"
            className="p-2 rounded-lg text-app-text-muted hover:text-app-text hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Total Summary */}
          <div className="p-4 rounded-xl border border-brand-border bg-brand-depth/70 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-app-text-dim">Order total</p>
              <p className="text-xl font-mono font-bold text-app-text tabular-nums">
                {format(Number(order.totalUsd || 0))}
              </p>
              {!isUsd && (
                <p className="text-xs font-mono text-app-text-dim tabular-nums">
                  {formatUsdRef(Number(order.totalUsd || 0))}
                </p>
              )}
            </div>
            <div className="text-right text-xs text-app-text-muted space-y-0.5">
              <p className="font-semibold text-app-text capitalize">
                {order.paymentMethod.replace(/_/g, ' ')}
              </p>
              <p>{order.buyerMarkedPaid ? 'Buyer marked paid' : 'Payment pending'}</p>
            </div>
          </div>

          {/* Highlighted Buyer Payment Message Card */}
          {(order.paymentReference || order.paymentMessage || order.buyerMarkedPaid) && (
            <div className="p-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <MessageSquare size={15} />
                  <span>Buyer Payment Message</span>
                </div>
                {order.paymentReference && (
                  <button
                    type="button"
                    onClick={handleCopyRef}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200 hover:text-white cursor-pointer"
                  >
                    {copiedRef ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedRef ? 'Copied' : 'Copy ref'}</span>
                  </button>
                )}
              </div>
              {order.paymentReference && (
                <p className="text-xs text-app-text font-mono tabular-nums">
                  Reference: <span className="font-bold">{order.paymentReference}</span>
                </p>
              )}
              <p className="text-xs text-app-text-muted leading-relaxed whitespace-pre-line">
                {order.paymentMessage ||
                  (order.paymentReference
                    ? 'Buyer submitted payment reference above. Verify receipt before completing the order.'
                    : 'Buyer marked payment as sent without an additional note.')}
              </p>
            </div>
          )}

          {/* Buyer & Delivery Info */}
          <div className="space-y-2.5 pb-4 border-b border-brand-border">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-app-text-dim">Customer</p>
                <p className="text-sm font-semibold text-app-text">{order.buyerName || 'Customer'}</p>
              </div>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[36px] px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>WhatsApp buyer</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
            <p className="text-xs text-app-text-muted flex items-start gap-1.5">
              <MapPin size={13} className="text-brand-accent shrink-0 mt-0.5" />
              <span>
                {[order.deliveryAddress, order.deliveryCity, order.deliveryCountry]
                  .filter(Boolean)
                  .join(', ')}
                {order.buyerPhone ? ` · ${order.buyerPhone}` : ''}
              </span>
            </p>
          </div>

          {/* Items */}
          <div className="space-y-2 pb-4 border-b border-brand-border">
            <p className="text-xs font-semibold text-app-text-muted">Items</p>
            <div className="divide-y divide-brand-border/50">
              {(order.items || []).map((item, idx) => (
                <div
                  key={`${item.listingId}-${idx}`}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-brand-depth border border-brand-border overflow-hidden shrink-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-app-text-dim">
                          <Package size={15} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-app-text truncate">{item.title}</p>
                      <p className="text-app-text-dim tabular-nums">Qty {item.quantity}</p>
                    </div>
                  </div>
                  <span className="font-mono text-app-text tabular-nums shrink-0">
                    {format(Number(item.price || 0) * Number(item.quantity || 1))}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Fulfillment & Tracking Controls */}
          {order.status !== 'cancelled' && order.status !== 'completed' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-app-text">
                <Truck size={14} className="text-brand-accent" />
                <span>Tracking &amp; fulfillment</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  placeholder="Courier / rider name"
                  className="h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
                />
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Tracking number"
                  className="h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs font-mono text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
                />
              </div>
              <input
                type="text"
                value={estimatedDelivery}
                onChange={(e) => setEstimatedDelivery(e.target.value)}
                placeholder="Estimated delivery (e.g. Tomorrow 3 PM)"
                className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
              />

              <div className="flex flex-wrap gap-2 pt-1">
                {order.status === 'confirmed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleMarkProcessing}
                    className="min-h-[40px] px-4 rounded-xl border border-brand-border bg-brand-depth hover:bg-white/10 text-app-text text-xs font-semibold cursor-pointer disabled:opacity-40"
                  >
                    Mark Processing
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveTrackingShipped}
                  className="min-h-[40px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold hover:brightness-105 cursor-pointer disabled:opacity-40"
                >
                  Save Tracking &amp; Mark Shipped
                </button>
              </div>
            </div>
          )}

          {/* Two-Way Delivery & Payout Prompt */}
          {order.status !== 'cancelled' && (
            <div className="p-4 rounded-xl border border-brand-border bg-brand-depth/60 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-app-text-dim">Seller confirmed</p>
                  <p className={`font-semibold mt-0.5 ${order.sellerConfirmedDelivered ? 'text-emerald-400' : 'text-app-text-muted'}`}>
                    {order.sellerConfirmedDelivered ? 'Delivered' : 'Pending'}
                  </p>
                </div>
                <div>
                  <p className="text-app-text-dim">Buyer confirmed</p>
                  <p className={`font-semibold mt-0.5 ${order.buyerConfirmedReceived ? 'text-emerald-400' : 'text-app-text-muted'}`}>
                    {order.buyerConfirmedReceived ? 'Received' : 'Pending'}
                  </p>
                </div>
              </div>

              {!order.sellerConfirmedDelivered && order.status !== 'completed' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleConfirmDelivered()}
                  className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  <ShieldCheck size={15} />
                  <span>Confirm Delivered (2-way)</span>
                </button>
              )}

              {showPayoutPrompt && (
                <div className="pt-3 border-t border-brand-border space-y-2.5">
                  <p className="text-amber-300 font-semibold">
                    Add at least one payout method to unlock after buyer confirms receipt:
                  </p>
                  <input
                    type="text"
                    value={inlinePayout.paymentLink}
                    onChange={(e) => setInlinePayout((p) => ({ ...p, paymentLink: e.target.value }))}
                    placeholder="Payment link (PayPal, Flutterwave, Stripe...)"
                    className="w-full h-9 px-3 rounded-lg bg-brand-sidebar border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={inlinePayout.mobileMoneyProvider}
                      onChange={(e) => setInlinePayout((p) => ({ ...p, mobileMoneyProvider: e.target.value }))}
                      className="h-9 px-2.5 rounded-lg bg-brand-sidebar border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
                    >
                      {MOBILE_MONEY_PROVIDERS.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={inlinePayout.mobileMoneyNumber}
                      onChange={(e) => setInlinePayout((p) => ({ ...p, mobileMoneyNumber: e.target.value }))}
                      placeholder="Mobile money number"
                      className="h-9 px-3 rounded-lg bg-brand-sidebar border border-brand-border text-xs font-mono text-app-text outline-none focus:border-brand-primary"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy || !hasAnyPayoutMethod(inlinePayout)}
                    onClick={() => handleConfirmDelivered(inlinePayout)}
                    className="w-full min-h-[38px] rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-40"
                  >
                    Save payout &amp; confirm delivered
                  </button>
                </div>
              )}

              {bothConfirmed && order.status !== 'completed' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCompletePayment}
                  className="w-full min-h-[42px] px-4 rounded-xl bg-brand-primary text-on-primary font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  <CheckCircle2 size={15} />
                  <span>Confirm Payment Received &amp; Complete Order</span>
                </button>
              )}
            </div>
          )}

          {/* Cancel Order (Available for any non-completed, non-cancelled order) */}
          {order.status !== 'completed' && order.status !== 'cancelled' && (
            <div className="pt-3 border-t border-brand-border space-y-2.5">
              {!showCancelConfirm ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowCancelConfirm(true)}
                  className="w-full min-h-[40px] px-4 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40"
                >
                  <Ban size={14} />
                  <span>Cancel Order</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 space-y-2.5">
                  <p className="text-xs font-semibold text-rose-200">
                    Cancel Order #{order.orderId.slice(-6).toUpperCase()}?
                  </p>
                  <p className="text-[11px] text-rose-200/80">
                    The buyer will be notified immediately through the Notification Center.
                  </p>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Optional reason for buyer (e.g. Out of stock)"
                    maxLength={180}
                    className="w-full h-9 px-3 rounded-lg bg-brand-depth border border-rose-500/30 text-xs text-app-text placeholder:text-app-text-dim outline-none focus:border-rose-400"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setShowCancelConfirm(false);
                        setCancelReason('');
                      }}
                      className="flex-1 min-h-[38px] rounded-lg border border-brand-border bg-brand-depth text-xs font-semibold text-app-text hover:bg-white/10 cursor-pointer disabled:opacity-40"
                    >
                      Keep Order
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCancelOrder}
                      className="flex-1 min-h-[38px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                    >
                      {busy ? 'Cancelling...' : 'Confirm Cancel'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {order.status === 'cancelled' && (
            <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-200 flex items-center gap-2">
              <Ban size={15} className="shrink-0" />
              <span>This order has been cancelled and excluded from revenue statistics.</span>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
