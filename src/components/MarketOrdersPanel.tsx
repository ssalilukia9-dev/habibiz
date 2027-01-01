import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Smartphone,
  Star,
  Truck,
  Unlock,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  MOBILE_MONEY_PROVIDERS,
  MarketplaceOrderRecord,
  SellerPayoutDetails,
  buyerConfirmOrderReceived,
  cancelMarketplaceOrder,
  hasAnyPayoutMethod,
  loadSellerPayout,
  markBuyerPaymentSent,
  readOrderSettlementPayment,
  sanitizePayoutUrl,
  saveSellerPayout,
  sellerConfirmOrderDelivered,
  sellerConfirmPaymentCompleted,
  submitSellerOrderReview,
  toOrderTimeMs,
  updateOrderStatusBySeller,
} from '../services/marketOrdersService.ts';
import { SellerReviewModal } from './SellerReviewModal.tsx';
import { notificationService } from '../services/notificationService.ts';

interface MarketOrdersPanelProps {
  currentUser: any;
  buyerOrders: MarketplaceOrderRecord[];
  sellerOrders: MarketplaceOrderRecord[];
  onOpenStoreProfile: () => void;
  onNotify: (msg: string) => void;
}

const ORDER_STEPS = [
  { key: 'confirmed', label: 'Placed' },
  { key: 'processing', label: 'Preparing' },
  { key: 'shipped', label: 'In Transit' },
  { key: 'handshake', label: '2-Way Confirm' },
  { key: 'completed', label: 'Paid & Done' },
] as const;

function getProgressIndex(order: MarketplaceOrderRecord): number {
  if (order.status === 'cancelled') return -1;
  if (order.status === 'completed') return 5;
  if (order.status === 'payment_sent' || (order.buyerConfirmedReceived && order.sellerConfirmedDelivered)) {
    return 4;
  }
  if (order.status === 'shipped' || order.sellerConfirmedDelivered || order.buyerConfirmedReceived) {
    return 3;
  }
  if (order.status === 'processing') return 2;
  return 1;
}

function getReadableStatus(order: MarketplaceOrderRecord): string {
  switch (order.status) {
    case 'confirmed':
      return 'Order placed · awaiting seller prep';
    case 'processing':
      return 'Seller is preparing your package';
    case 'shipped':
      if (order.sellerConfirmedDelivered && !order.buyerConfirmedReceived) {
        return 'Seller confirmed delivery · awaiting buyer confirmation';
      }
      if (order.buyerConfirmedReceived && !order.sellerConfirmedDelivered) {
        return 'Buyer confirmed receipt · awaiting seller delivery confirmation';
      }
      return 'Package shipped & in transit';
    case 'ready_to_pay':
      return '2-way confirmed · payment details unlocked';
    case 'payment_sent':
      return 'Payment sent · awaiting seller verification';
    case 'completed':
      return 'Order completed';
    case 'cancelled':
      return 'Order cancelled';
    default:
      return order.status;
  }
}

function formatDateShort(val: any): string {
  const ms = toOrderTimeMs(val);
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const MarketOrdersPanel: React.FC<MarketOrdersPanelProps> = ({
  currentUser,
  buyerOrders,
  sellerOrders,
  onOpenStoreProfile,
  onNotify,
}) => {
  const uid = currentUser?.uid || '';
  const [roleView, setRoleView] = useState<'buying' | 'selling'>('buying');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Per-order shipping form drafts (seller)
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { carrier: string; trackingNumber: string; estimatedDelivery: string }>
  >({});

  // Per-order payment reference & message drafts (buyer)
  const [paymentRefDrafts, setPaymentRefDrafts] = useState<Record<string, string>>({});
  const [paymentMsgDrafts, setPaymentMsgDrafts] = useState<Record<string, string>>({});

  // Unlocked settlement payment details keyed by orderId
  const [settlementMap, setSettlementMap] = useState<Record<string, SellerPayoutDetails>>({});

  // Inline payout setup if seller tries to confirm delivery without having configured payout info
  const [sellerPayout, setSellerPayout] = useState<SellerPayoutDetails | null>(null);
  const [payoutPromptOrderId, setPayoutPromptOrderId] = useState<string | null>(null);
  const [inlinePayout, setInlinePayout] = useState<SellerPayoutDetails>({
    paymentLink: '',
    mobileMoneyProvider: MOBILE_MONEY_PROVIDERS[0],
    mobileMoneyNumber: '',
    otherPaymentDetails: '',
  });
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [reviewOrder, setReviewOrder] = useState<MarketplaceOrderRecord | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    if (!uid) return;
    loadSellerPayout(uid).then((prof) => {
      if (!prof) return;
      setSellerPayout(prof);
      setInlinePayout({
        paymentLink: prof.paymentLink || '',
        mobileMoneyProvider: prof.mobileMoneyProvider || MOBILE_MONEY_PROVIDERS[0],
        mobileMoneyNumber: prof.mobileMoneyNumber || '',
        otherPaymentDetails: prof.otherPaymentDetails || '',
      });
    });
  }, [uid]);

  // Fetch protected payment details for orders unlocked by both parties (or seller view)
  useEffect(() => {
    if (!uid) return;
    const allOrders = [...buyerOrders, ...sellerOrders];
    const eligible = allOrders.filter((o) => {
      const isSeller = Array.isArray(o.sellerIds) && o.sellerIds.includes(uid);
      const bothConfirmed = Boolean(o.buyerConfirmedReceived && o.sellerConfirmedDelivered);
      return (bothConfirmed || (isSeller && o.sellerConfirmedDelivered)) && !settlementMap[o.orderId];
    });
    if (eligible.length === 0) return;

    let cancelled = false;
    Promise.all(
      eligible.map(async (order) => {
        const data = await readOrderSettlementPayment(uid, order);
        return data ? ([order.orderId, data] as const) : null;
      })
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, SellerPayoutDetails> = {};
      results.forEach((entry) => {
        if (entry) updates[entry[0]] = entry[1];
      });
      if (Object.keys(updates).length > 0) {
        setSettlementMap((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [uid, buyerOrders, sellerOrders, settlementMap]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify('Could not copy automatically. Please select and copy the text.');
    }
  };

  const activeOrders = roleView === 'buying' ? buyerOrders : sellerOrders;
  const activeCountBuying = buyerOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;
  const activeCountSelling = sellerOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const handleSellerAdvance = async (
    order: MarketplaceOrderRecord,
    nextStatus: 'processing' | 'shipped'
  ) => {
    setBusyOrderId(order.orderId);
    try {
      const draft = trackingDrafts[order.orderId];
      await updateOrderStatusBySeller(uid, order, {
        status: nextStatus,
        ...(nextStatus === 'shipped' && draft
          ? {
              carrier: draft.carrier,
              trackingNumber: draft.trackingNumber,
              estimatedDelivery: draft.estimatedDelivery,
            }
          : {}),
      });
      onNotify(
        nextStatus === 'processing'
          ? `Order #${order.orderId.slice(-6).toUpperCase()} marked as preparing.`
          : `Order #${order.orderId.slice(-6).toUpperCase()} marked as shipped with tracking.`
      );
      void notificationService.dispatchBuyerOrderUpdateNotification({
        buyerId: order.buyerId,
        sellerId: uid,
        orderId: order.orderId,
        title:
          nextStatus === 'processing'
            ? `Order #${order.orderId.slice(-6).toUpperCase()} Preparing`
            : `Order #${order.orderId.slice(-6).toUpperCase()} Shipped`,
        body:
          nextStatus === 'processing'
            ? 'The seller is preparing your order. Tap to track progress.'
            : `Your order is on the way${draft?.trackingNumber ? ` (Tracking: ${draft.trackingNumber})` : ''}.`,
      });
    } catch (err) {
      console.error('Order update error:', err);
      onNotify('Could not update order status right now. Please try again.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSellerConfirmDelivered = async (
    order: MarketplaceOrderRecord,
    overridePayout?: SellerPayoutDetails
  ) => {
    const chosenPayout = overridePayout || sellerPayout;
    if (!hasAnyPayoutMethod(chosenPayout)) {
      setPayoutPromptOrderId(order.orderId);
      return;
    }

    setBusyOrderId(order.orderId);
    try {
      if (overridePayout) {
        const saved = await saveSellerPayout(uid, overridePayout);
        setSellerPayout(saved);
      }
      await sellerConfirmOrderDelivered(uid, order, chosenPayout!);
      setSettlementMap((prev) => ({ ...prev, [order.orderId]: chosenPayout! }));
      setPayoutPromptOrderId(null);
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
          : 'Delivery confirmed. Waiting for buyer receipt confirmation to unlock payment.'
      );
    } catch (err) {
      console.error('Seller delivery confirm error:', err);
      onNotify('Could not save delivery confirmation right now. Please try again.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleBuyerConfirmReceived = async (order: MarketplaceOrderRecord) => {
    setBusyOrderId(order.orderId);
    try {
      const updated = await buyerConfirmOrderReceived(uid, order);
      if (Array.isArray(order.sellerIds) && order.sellerIds.length > 0) {
        void notificationService.dispatchMarketOrderNotification({
          sellerIds: order.sellerIds,
          buyerId: uid,
          orderId: order.orderId,
          eventType: 'seller_order_received',
          title: `Order Received · #${order.orderId.slice(-6).toUpperCase()}`,
          body: updated.sellerConfirmedDelivered
            ? `${order.buyerName || 'Buyer'} confirmed receipt. Payment details are now unlocked.`
            : `${order.buyerName || 'Buyer'} confirmed receiving the package. Tap to confirm delivery and unlock payment.`,
          actionUrl: '/#/seller-hub?section=orders',
        });
      }
      if (updated.sellerConfirmedDelivered) {
        const payment = await readOrderSettlementPayment(uid, updated);
        if (payment) {
          setSettlementMap((prev) => ({ ...prev, [order.orderId]: payment }));
        }
        onNotify('Receipt confirmed by both sides. Payment details are now unlocked below.');
      } else {
        onNotify('Receipt confirmed. Payment details will unlock once the seller also confirms delivery.');
      }
    } catch (err) {
      console.error('Buyer receipt confirm error:', err);
      onNotify('Could not confirm receipt right now. Please try again.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleBuyerMarkPaid = async (order: MarketplaceOrderRecord) => {
    setBusyOrderId(order.orderId);
    try {
      const ref = paymentRefDrafts[order.orderId] || '';
      const msg = paymentMsgDrafts[order.orderId] || '';
      await markBuyerPaymentSent(uid, order, ref, msg);
      if (Array.isArray(order.sellerIds) && order.sellerIds.length > 0) {
        void notificationService.dispatchMarketOrderNotification({
          sellerIds: order.sellerIds,
          buyerId: uid,
          orderId: order.orderId,
          eventType: 'seller_payment_sent',
          title: `Payment Sent · Order #${order.orderId.slice(-6).toUpperCase()}`,
          body: `${order.buyerName || 'Buyer'} marked $${Number(order.totalUsd || 0).toFixed(2)} USD as paid${ref ? ` (Ref: ${ref})` : ''}. Tap to verify in Seller Hub.`,
          actionUrl: '/#/seller-hub?section=orders',
        });
      }
      onNotify('Payment marked as sent. The seller can now confirm receipt and complete the order.');
    } catch (err) {
      console.error('Buyer mark paid error:', err);
      onNotify('Could not record payment confirmation right now.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSellerComplete = async (order: MarketplaceOrderRecord) => {
    setBusyOrderId(order.orderId);
    try {
      await sellerConfirmPaymentCompleted(uid, order);
      void notificationService.dispatchBuyerOrderUpdateNotification({
        buyerId: order.buyerId,
        sellerId: uid,
        orderId: order.orderId,
        title: `Order Completed · #${order.orderId.slice(-6).toUpperCase()}`,
        body: 'The seller confirmed your payment and completed the order. JazakAllahu Khayran!',
      });
      onNotify(`Order #${order.orderId.slice(-6).toUpperCase()} completed. JazakAllahu Khayran!`);
    } catch (err) {
      console.error('Seller complete order error:', err);
      onNotify('Could not mark order as completed right now.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCancelOrder = async (order: MarketplaceOrderRecord) => {
    setBusyOrderId(order.orderId);
    try {
      await cancelMarketplaceOrder(uid, order);
      setConfirmCancelOrderId(null);
      if (roleView === 'buying' && Array.isArray(order.sellerIds) && order.sellerIds.length > 0) {
        void notificationService.dispatchMarketOrderNotification({
          sellerIds: order.sellerIds,
          buyerId: uid,
          orderId: order.orderId,
          eventType: 'seller_order_cancelled',
          title: `Order Cancelled · #${order.orderId.slice(-6).toUpperCase()}`,
          body: `${order.buyerName || 'Buyer'} cancelled this order ($${Number(order.totalUsd || 0).toFixed(2)} USD).`,
          actionUrl: '/#/seller-hub?section=orders',
        });
      } else if (roleView === 'selling') {
        void notificationService.dispatchBuyerOrderUpdateNotification({
          buyerId: order.buyerId,
          sellerId: uid,
          orderId: order.orderId,
          title: `Order Cancelled · #${order.orderId.slice(-6).toUpperCase()}`,
          body: 'The seller cancelled this order. Open Orders for details.',
        });
      }
      onNotify(`Order #${order.orderId.slice(-6).toUpperCase()} cancelled.`);
    } catch (err) {
      console.error('Cancel order error:', err);
      onNotify('Could not cancel this order right now.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSubmitReview = async (rating: number, comment: string) => {
    if (!reviewOrder) return;
    setIsSubmittingReview(true);
    try {
      await submitSellerOrderReview({
        uid,
        buyerName: currentUser?.displayName || reviewOrder.buyerName || 'Verified Buyer',
        order: reviewOrder,
        rating,
        comment,
      });
      if (Array.isArray(reviewOrder.sellerIds) && reviewOrder.sellerIds.length > 0) {
        void notificationService.dispatchMarketOrderNotification({
          sellerIds: reviewOrder.sellerIds,
          buyerId: uid,
          orderId: reviewOrder.orderId,
          eventType: 'seller_new_review',
          title: `New ${rating}★ Store Review`,
          body: `${currentUser?.displayName || reviewOrder.buyerName || 'A verified buyer'}: "${comment.slice(0, 100)}"`,
          actionUrl: '/#/seller-hub?section=verification',
          tag: `seller-review-${reviewOrder.orderId}`,
        });
      }
      onNotify(`Thank you! Your ${rating}-star seller review has been submitted.`);
      setReviewOrder(null);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Role Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-white">Tracked Orders &amp; Protected Payments</h3>
          <p className="text-xs text-slate-400">
            For physical goods, seller payment details stay locked until both the buyer confirms receipt and the seller confirms delivery.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setRoleView('buying')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              roleView === 'buying'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Purchases ({buyerOrders.length}
            {activeCountBuying > 0 ? ` · ${activeCountBuying} active` : ''})
          </button>
          <button
            type="button"
            onClick={() => setRoleView('selling')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              roleView === 'selling'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Store Orders ({sellerOrders.length}
            {activeCountSelling > 0 ? ` · ${activeCountSelling} active` : ''})
          </button>
        </div>
      </div>

      {/* Seller Payout Reminder */}
      {roleView === 'selling' && !hasAnyPayoutMethod(sellerPayout) && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-100">
            <Wallet size={16} className="text-amber-300 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Add your payment link or mobile money number in your store profile so buyers can pay once both sides confirm delivery.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenStoreProfile}
            className="min-h-[38px] px-4 rounded-lg bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer hover:brightness-105"
          >
            Set up payout details
          </button>
        </div>
      )}

      {/* Empty State */}
      {activeOrders.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl border border-white/10 bg-slate-900/40 space-y-3">
          <Package size={32} className="text-slate-500 mx-auto" />
          <h4 className="text-base font-semibold text-white">
            {roleView === 'buying' ? 'No purchases yet' : 'No store orders yet'}
          </h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            {roleView === 'buying'
              ? 'When you check out items from the Supermarket Cart, every delivery milestone and payment release will appear here.'
              : 'Orders placed by buyers for your listings will appear here with shipment tracking and two-way confirmation.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeOrders.map((order) => {
            const progressIdx = getProgressIndex(order);
            const bothConfirmed = Boolean(
              order.buyerConfirmedReceived && order.sellerConfirmedDelivered
            );
            const isCoinOnly = order.paymentMethod === 'coins';
            const isDigitalOnly = order.hasPhysicalItems === false;
            const paymentUnlocked = bothConfirmed && !isCoinOnly && !isDigitalOnly;
            const settlement = settlementMap[order.orderId];
            const safePayLink = sanitizePayoutUrl(settlement?.paymentLink);
            const isBusy = busyOrderId === order.orderId;
            const draftTracking = trackingDrafts[order.orderId] || {
              carrier: order.carrier || '',
              trackingNumber: order.trackingNumber || '',
              estimatedDelivery: order.estimatedDelivery || '',
            };
            const canCancel =
              !bothConfirmed &&
              order.status !== 'completed' &&
              order.status !== 'cancelled' &&
              order.status !== 'payment_sent';

            return (
              <article
                key={order.orderId}
                className="rounded-2xl border border-white/10 bg-slate-900/60 overflow-hidden"
              >
                {/* Top Row */}
                <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono font-semibold text-white tabular-nums">
                        Order #{order.orderId.slice(-8).toUpperCase()}
                      </span>
                      {order.createdAt && (
                        <>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400">{formatDateShort(order.createdAt)}</span>
                        </>
                      )}
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300 font-medium">
                        {getReadableStatus(order)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <MapPin size={12} className="text-slate-500 shrink-0" />
                      <span>
                        {roleView === 'selling' ? `${order.buyerName} · ${order.buyerPhone} · ` : ''}
                        {order.deliveryCity}, {order.deliveryCountry}
                      </span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                    <p className="text-sm font-semibold text-white">
                      ${Number(order.totalUsd || 0).toFixed(2)} USD
                    </p>
                    <p className="text-xs text-slate-400">
                      {isCoinOnly
                        ? `${Number(order.totalCoins || 0).toLocaleString()} Coins (paid)`
                        : isDigitalOnly
                          ? 'Digital delivery'
                          : 'Physical goods · 2-way tracked'}
                    </p>
                  </div>
                </div>

                {/* Items List */}
                <div className="px-4 sm:px-5 py-3 divide-y divide-white/5 border-b border-white/10">
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={`${order.orderId}-${item.listingId}-${idx}`}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-black/50 border border-white/10 overflow-hidden shrink-0">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-600">
                              <Package size={15} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{item.title}</p>
                          <p className="text-slate-400">
                            Qty {item.quantity} · {item.sellerName}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-slate-200 tabular-nums shrink-0">
                        ${(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Step Progress Tracker */}
                {order.status !== 'cancelled' && !isDigitalOnly && (
                  <div className="px-4 sm:px-5 py-4 border-b border-white/10">
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {ORDER_STEPS.map((step, i) => {
                        const stepNum = i + 1;
                        const done = progressIdx > stepNum || order.status === 'completed';
                        const active = progressIdx === stepNum && order.status !== 'completed';
                        return (
                          <div key={step.key} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                done
                                  ? 'bg-emerald-400'
                                  : active
                                    ? 'bg-amber-400'
                                    : 'bg-white/10'
                              }`}
                            />
                            <p
                              className={`text-[10px] sm:text-[11px] font-medium truncate ${
                                done
                                  ? 'text-emerald-300'
                                  : active
                                    ? 'text-amber-300'
                                    : 'text-slate-500'
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {(order.carrier || order.trackingNumber || order.estimatedDelivery) && (
                      <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                          <Truck size={13} className="text-amber-400" />
                          {order.carrier || 'Courier'}
                        </span>
                        {order.trackingNumber && (
                          <span className="font-mono text-slate-300">
                            Tracking: {order.trackingNumber}
                          </span>
                        )}
                        {order.estimatedDelivery && (
                          <span className="text-slate-400">
                            ETA: {order.estimatedDelivery}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Two-Way Delivery Handshake & Payment Release Area */}
                {!isCoinOnly && !isDigitalOnly && order.status !== 'cancelled' && (
                  <div className="p-4 sm:p-5 space-y-4">
                    {/* 2-Way Status Checklist */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="flex items-start gap-2.5">
                        {order.sellerConfirmedDelivered ? (
                          <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Clock size={16} className="text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-semibold text-white">Seller confirmed delivered</p>
                          <p className="text-slate-400">
                            {order.sellerConfirmedDelivered
                              ? `Confirmed${order.sellerConfirmedAt ? ` · ${formatDateShort(order.sellerConfirmedAt)}` : ''}`
                              : 'Waiting for seller to confirm handover'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        {order.buyerConfirmedReceived ? (
                          <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Clock size={16} className="text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-semibold text-white">Buyer confirmed received</p>
                          <p className="text-slate-400">
                            {order.buyerConfirmedReceived
                              ? `Confirmed${order.buyerConfirmedAt ? ` · ${formatDateShort(order.buyerConfirmedAt)}` : ''}`
                              : 'Waiting for buyer to confirm receipt'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Locked vs Unlocked Payment Section */}
                    {!paymentUnlocked ? (
                      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start gap-2.5 text-xs text-slate-300">
                        <Lock size={15} className="text-slate-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-200">Payment details locked</p>
                          <p className="text-slate-400 leading-relaxed">
                            This payment section opens automatically once <strong className="text-slate-200">both</strong> delivery confirmations above are completed.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/30 space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
                            <Unlock size={15} />
                            <span>Payment section unlocked</span>
                          </div>
                          <span className="text-[11px] text-emerald-200/80 font-mono tabular-nums">
                            Amount due: ${Number(order.totalUsd || 0).toFixed(2)} USD
                          </span>
                        </div>

                        {settlement && hasAnyPayoutMethod(settlement) ? (
                          <div className="space-y-2.5 text-xs">
                            {settlement.paymentLink && (
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-t border-emerald-500/15">
                                <div className="min-w-0">
                                  <p className="text-slate-400 flex items-center gap-1.5">
                                    <Link2 size={12} className="text-emerald-400" />
                                    <span>Payment link</span>
                                  </p>
                                  <p className="text-white font-medium truncate">
                                    {settlement.paymentLink}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy(settlement.paymentLink, `${order.orderId}-link`)
                                    }
                                    className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    {copiedKey === `${order.orderId}-link` ? (
                                      <Check size={13} className="text-emerald-400" />
                                    ) : (
                                      <Copy size={13} />
                                    )}
                                    <span>{copiedKey === `${order.orderId}-link` ? 'Copied' : 'Copy'}</span>
                                  </button>
                                  {safePayLink && (
                                    <a
                                      href={safePayLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="min-h-[34px] px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <span>Open link</span>
                                      <ExternalLink size={13} />
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}

                            {settlement.mobileMoneyNumber && (
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-t border-emerald-500/15">
                                <div>
                                  <p className="text-slate-400 flex items-center gap-1.5">
                                    <Smartphone size={12} className="text-emerald-400" />
                                    <span>{settlement.mobileMoneyProvider || 'Mobile Money'}</span>
                                  </p>
                                  <p className="text-white font-mono font-semibold text-sm tabular-nums">
                                    {settlement.mobileMoneyNumber}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(settlement.mobileMoneyNumber, `${order.orderId}-momo`)
                                  }
                                  className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                                >
                                  {copiedKey === `${order.orderId}-momo` ? (
                                    <Check size={13} className="text-emerald-400" />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                  <span>{copiedKey === `${order.orderId}-momo` ? 'Copied' : 'Copy number'}</span>
                                </button>
                              </div>
                            )}

                            {settlement.otherPaymentDetails && (
                              <div className="py-2 border-t border-emerald-500/15 space-y-1">
                                <p className="text-slate-400">Other payment instructions</p>
                                <p className="text-slate-100 whitespace-pre-line leading-relaxed">
                                  {settlement.otherPaymentDetails}
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-300">
                            Waiting for seller payout instructions to load. Refresh shortly or message the seller.
                          </p>
                        )}

                        {order.paymentReference && (
                          <p className="text-xs text-emerald-200 pt-2 border-t border-emerald-500/15 font-mono">
                            Buyer payment reference: {order.paymentReference}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Action Controls */}
                    {order.status !== 'completed' && (
                      <div className="pt-2 border-t border-white/10 space-y-3">
                        {/* SELLER CONTROLS */}
                        {roleView === 'selling' && (
                          <>
                            {order.status === 'confirmed' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSellerAdvance(order, 'processing')}
                                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? 'Updating...' : 'Start preparing package'}
                              </button>
                            )}

                            {(order.status === 'confirmed' || order.status === 'processing') && (
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                <input
                                  type="text"
                                  value={draftTracking.carrier}
                                  onChange={(e) =>
                                    setTrackingDrafts((prev) => ({
                                      ...prev,
                                      [order.orderId]: { ...draftTracking, carrier: e.target.value },
                                    }))
                                  }
                                  placeholder="Courier / rider name"
                                  className="min-h-[40px] bg-black/50 border border-white/15 rounded-lg px-3 text-xs text-white outline-none focus:border-amber-400"
                                />
                                <input
                                  type="text"
                                  value={draftTracking.trackingNumber}
                                  onChange={(e) =>
                                    setTrackingDrafts((prev) => ({
                                      ...prev,
                                      [order.orderId]: {
                                        ...draftTracking,
                                        trackingNumber: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="Tracking number (optional)"
                                  className="min-h-[40px] bg-black/50 border border-white/15 rounded-lg px-3 text-xs text-white font-mono outline-none focus:border-amber-400"
                                />
                                <input
                                  type="text"
                                  value={draftTracking.estimatedDelivery}
                                  onChange={(e) =>
                                    setTrackingDrafts((prev) => ({
                                      ...prev,
                                      [order.orderId]: {
                                        ...draftTracking,
                                        estimatedDelivery: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="ETA (e.g. Tomorrow 3 PM)"
                                  className="min-h-[40px] bg-black/50 border border-white/15 rounded-lg px-3 text-xs text-white outline-none focus:border-amber-400"
                                />
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleSellerAdvance(order, 'shipped')}
                                  className="min-h-[40px] px-4 rounded-lg bg-white text-slate-950 hover:bg-slate-200 font-semibold text-xs cursor-pointer disabled:opacity-50"
                                >
                                  Mark shipped
                                </button>
                              </div>
                            )}

                            {!order.sellerConfirmedDelivered && (
                              <div className="space-y-3">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleSellerConfirmDelivered(order)}
                                  className="min-h-[42px] px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                  <ShieldCheck size={15} />
                                  <span>
                                    {isBusy ? 'Saving...' : 'Confirm package delivered'}
                                  </span>
                                </button>

                                {payoutPromptOrderId === order.orderId && (
                                  <div className="p-4 rounded-xl bg-black/40 border border-amber-400/35 space-y-3">
                                    <p className="text-xs font-semibold text-amber-200">
                                      Add at least one payment method before confirming delivery (stays hidden until buyer also confirms receipt):
                                    </p>
                                    <input
                                      type="text"
                                      value={inlinePayout.paymentLink}
                                      onChange={(e) =>
                                        setInlinePayout((prev) => ({
                                          ...prev,
                                          paymentLink: e.target.value,
                                        }))
                                      }
                                      placeholder="Payment link (PayPal, Stripe, Flutterwave, etc.)"
                                      className="w-full min-h-[40px] bg-black/50 border border-white/15 rounded-lg px-3 text-xs text-white outline-none focus:border-emerald-400"
                                    />
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      <select
                                        value={inlinePayout.mobileMoneyProvider}
                                        onChange={(e) =>
                                          setInlinePayout((prev) => ({
                                            ...prev,
                                            mobileMoneyProvider: e.target.value,
                                          }))
                                        }
                                        className="min-h-[40px] bg-black/50 border border-white/15 rounded-lg px-3 text-xs text-white outline-none focus:border-emerald-400"
                                      >
                                        {MOBILE_MONEY_PROVIDERS.map((p) => (
                                          <option key={p} value={p}>
                                            {p}
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        type="text"
                                        value={inlinePayout.mobileMoneyNumber}
                                        onChange={(e) =>
                                          setInlinePayout((prev) => ({
                                            ...prev,
                                            mobileMoneyNumber: e.target.value,
                                          }))
                                        }
                                        placeholder="Mobile money number"
                                        className="min-h-[40px] bg-black/50 border border-white/15 rounded-lg px-3 text-xs text-white font-mono outline-none focus:border-emerald-400"
                                      />
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={inlinePayout.otherPaymentDetails}
                                      onChange={(e) =>
                                        setInlinePayout((prev) => ({
                                          ...prev,
                                          otherPaymentDetails: e.target.value,
                                        }))
                                      }
                                      placeholder="Other payment instructions (optional)"
                                      className="w-full bg-black/50 border border-white/15 rounded-lg p-2.5 text-xs text-white outline-none focus:border-emerald-400 resize-none"
                                    />
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setPayoutPromptOrderId(null)}
                                        className="min-h-[38px] px-4 rounded-lg bg-white/10 text-slate-200 text-xs font-medium cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!hasAnyPayoutMethod(inlinePayout) || isBusy}
                                        onClick={() =>
                                          handleSellerConfirmDelivered(order, inlinePayout)
                                        }
                                        className="min-h-[38px] px-4 rounded-lg bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-40"
                                      >
                                        Save &amp; confirm delivered
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {bothConfirmed && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSellerComplete(order)}
                                className="min-h-[42px] px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 size={15} />
                                <span>
                                  {order.status === 'payment_sent'
                                    ? 'Confirm payment received & complete'
                                    : 'Mark payment received & complete'}
                                </span>
                              </button>
                            )}
                          </>
                        )}

                        {/* BUYER CONTROLS */}
                        {roleView === 'buying' && (
                          <>
                            {!order.buyerConfirmedReceived && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleBuyerConfirmReceived(order)}
                                className="min-h-[42px] px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 size={15} />
                                <span>
                                  {isBusy ? 'Confirming...' : 'Confirm order received'}
                                </span>
                              </button>
                            )}

                            {paymentUnlocked && !order.buyerMarkedPaid && (
                              <div className="space-y-2">
                                <textarea
                                  rows={2}
                                  value={paymentMsgDrafts[order.orderId] || ''}
                                  onChange={(e) =>
                                    setPaymentMsgDrafts((prev) => ({
                                      ...prev,
                                      [order.orderId]: e.target.value,
                                    }))
                                  }
                                  placeholder="Optional payment message to seller (e.g. sender name, mobile money network, time sent)"
                                  className="w-full bg-black/50 border border-white/15 rounded-lg p-2.5 text-xs text-white outline-none focus:border-emerald-400 resize-none"
                                />
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    value={paymentRefDrafts[order.orderId] || ''}
                                    onChange={(e) =>
                                      setPaymentRefDrafts((prev) => ({
                                        ...prev,
                                        [order.orderId]: e.target.value,
                                      }))
                                    }
                                    placeholder="Optional payment / transaction reference"
                                    className="flex-1 min-h-[40px] bg-black/50 border border-white/15 rounded-lg px-3 text-xs text-white font-mono outline-none focus:border-emerald-400"
                                  />
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleBuyerMarkPaid(order)}
                                    className="min-h-[40px] px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer disabled:opacity-50"
                                  >
                                    {isBusy ? 'Saving...' : "I've sent payment"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </>
                        )}

                        {/* Cancel Action */}
                        {canCancel && (
                          <div className="flex items-center gap-2 pt-1">
                            {confirmCancelOrderId === order.orderId ? (
                              <>
                                <span className="text-xs text-rose-300">Cancel this order?</span>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleCancelOrder(order)}
                                  className="text-xs font-semibold text-rose-300 underline cursor-pointer"
                                >
                                  Yes, cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelOrderId(null)}
                                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                                >
                                  Keep order
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelOrderId(order.orderId)}
                                className="text-xs text-slate-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle size={13} />
                                <span>Cancel order</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Buyer Verified Seller Review Section (Unlocks once order is confirmed as received) */}
                {roleView === 'buying' && order.status !== 'cancelled' && order.buyerConfirmedReceived && (
                  <div className="px-4 sm:px-5 py-3.5 border-t border-white/10 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {order.buyerReviewed ? (
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                          <span className="inline-flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={12}
                                className={
                                  star <= Number(order.buyerRating || 5)
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-600'
                                }
                              />
                            ))}
                          </span>
                          <span className="tabular-nums">
                            You rated this seller {Number(order.buyerRating || 5)}/5
                          </span>
                        </div>
                        {order.buyerReviewComment && (
                          <p className="text-xs text-slate-300 truncate">
                            &ldquo;{order.buyerReviewComment}&rdquo;
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-semibold text-white">
                            How was your experience with this seller?
                          </p>
                          <p className="text-xs text-slate-400">
                            Review unlocked after confirming your order was received.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReviewOrder(order)}
                          className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Star size={14} className="fill-slate-950" />
                          <span>Rate &amp; review seller</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <SellerReviewModal
        order={reviewOrder}
        isSubmitting={isSubmittingReview}
        onClose={() => {
          if (!isSubmittingReview) setReviewOrder(null);
        }}
        onSubmit={handleSubmitReview}
      />
    </div>
  );
};
