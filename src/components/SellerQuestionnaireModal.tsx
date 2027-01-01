import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Store,
  Globe,
  Clock,
  Truck,
  Users,
  ClipboardCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  MapPin,
  ShieldCheck,
  Lock,
  Link2,
  Smartphone,
  Wallet
} from 'lucide-react';
import { doc, setDoc, serverTimestamp, db } from '../lib/sanctuaryStore.ts';
import { auth } from '../lib/sanctuaryAuth.ts';
import {
  MOBILE_MONEY_PROVIDERS,
  SellerPayoutDetails,
  getLocalSellerPayout,
  loadSellerPayout,
  saveSellerPayout
} from '../services/marketOrdersService.ts';
import {
  SellerComplianceRecord,
  getLocalSellerCompliance,
  loadSellerCompliance,
  saveSellerCompliance
} from '../services/sellerHubService.ts';
import {
  SellerTermsOfSaleModal,
  TERMS_OF_SALE_VERSION
} from './SellerTermsOfSaleModal.tsx';
import {
  getSellerTrialState,
  startSellerTrial
} from '../services/sellerTrialService.ts';
import {
  SHIPPING_COUNTRIES_CATALOG,
  WORLD_COUNTRY_NAMES,
  getCountryByName
} from '../data/worldCountries.ts';
import { CountryPhoneInput } from './CountryPhoneInput.tsx';

export { SHIPPING_COUNTRIES_CATALOG };

export const SUPERMARKET_AISLES = [
  'Worship & Prayer',
  'Quran & Books',
  'Attar & Fragrance',
  'Modest Fashion',
  'Organic Pantry & Dates',
  'Home & Decor',
  'Wellness & Sunnah Care',
  'Digital Resources',
  'Gifts & Hampers'
] as const;

export const DELIVERY_CHANNELS = [
  'Door-to-Door Courier (DHL / FedEx / Aramex)',
  'Local Same-Day Express Rider',
  'Sanctuary Pickup Counter / Masjid Hub',
  'Cash on Delivery / Escrow Protected',
  'Postal Tracked Parcel',
  'Instant Digital Delivery (0s)'
] as const;

export interface SellerProfile {
  userId?: string;
  sellerId: string;
  sellerName?: string;
  storeName: string;
  primaryAisle: string;
  whatsappNumber: string;
  howOrdersMade: string;
  confirmationSla: string;
  prepTime: string;
  localDeliveryTime: string;
  intlDeliveryTime: string;
  worldwideShipping: boolean;
  countriesServed: string[];
  dispatchCity: string;
  dispatchCountry: string;
  partners?: string;
  deliveryMethods: string[];
  packagingPolicy: string;
  returnPolicy: string;
  verifiedPremium: boolean;
  halalPledgeAccepted?: boolean;
  halalPledgeAcceptedAt?: string;
  termsOfSaleAccepted?: boolean;
  termsOfSaleAcceptedAt?: string;
  termsOfSaleVersion?: string;
  verificationStatus?: 'pending' | 'verified' | 'action_required' | string;
  completedAt: string;
  updatedAt?: string;
}

/**
 * Produces a bounded Firestore payload matching firestore.rules isValidSellerProfile:
 * includes required userId, enforces storeName <= 160 and whatsappNumber <= 40,
 * and stays strictly within the 32-key document cap.
 */
export function buildFirestoreSellerPayload(uid: string, profile: SellerProfile) {
  return {
    userId: uid,
    sellerName: (profile.sellerName || 'Verified Seller').trim().slice(0, 120),
    storeName: profile.storeName.trim().slice(0, 160),
    primaryAisle: profile.primaryAisle,
    whatsappNumber: profile.whatsappNumber.trim().slice(0, 40),
    howOrdersMade: profile.howOrdersMade.trim(),
    confirmationSla: profile.confirmationSla,
    prepTime: profile.prepTime,
    localDeliveryTime: profile.localDeliveryTime,
    intlDeliveryTime: profile.intlDeliveryTime,
    worldwideShipping: Boolean(profile.worldwideShipping),
    countriesServed: Array.isArray(profile.countriesServed) ? profile.countriesServed : [],
    dispatchCity: profile.dispatchCity.trim(),
    dispatchCountry: profile.dispatchCountry.trim(),
    partners: (profile.partners || '').trim(),
    deliveryMethods: Array.isArray(profile.deliveryMethods) ? profile.deliveryMethods : [],
    packagingPolicy: profile.packagingPolicy.trim(),
    returnPolicy: profile.returnPolicy.trim(),
    halalPledgeAccepted: Boolean(profile.halalPledgeAccepted),
    halalPledgeAcceptedAt: profile.halalPledgeAcceptedAt || '',
    termsOfSaleAccepted: Boolean(profile.termsOfSaleAccepted),
    termsOfSaleAcceptedAt: profile.termsOfSaleAcceptedAt || '',
    termsOfSaleVersion: profile.termsOfSaleVersion || TERMS_OF_SALE_VERSION,
    verificationStatus: profile.verificationStatus || 'pending',
    updatedAt: serverTimestamp()
  };
}

interface SellerQuestionnaireModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  isPremiumUser: boolean;
  isPaidPremium?: boolean;
  isAdmin: boolean;
  existingProfile?: SellerProfile | null;
  onCompleted: (profile: SellerProfile) => void;
  variant?: 'modal' | 'page';
  cancelLabel?: string;
}

export function getLocalSellerProfile(uid?: string): SellerProfile | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`sanctuary_seller_profile_${uid}`);
    return raw ? (JSON.parse(raw) as SellerProfile) : null;
  } catch {
    return null;
  }
}

export const SellerQuestionnaireModal: React.FC<SellerQuestionnaireModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  isPremiumUser,
  isPaidPremium = false,
  isAdmin,
  existingProfile,
  onCompleted,
  variant = 'modal',
  cancelLabel = 'Cancel'
}) => {
  const [storeName, setStoreName] = useState('');
  const [primaryAisle, setPrimaryAisle] = useState<string>(SUPERMARKET_AISLES[0]);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [howOrdersMade, setHowOrdersMade] = useState('');
  const [confirmationSla, setConfirmationSla] = useState('Within 2 hours');
  const [prepTime, setPrepTime] = useState('Same day / Within 24 hours');
  const [localDeliveryTime, setLocalDeliveryTime] = useState('1–2 business days');
  const [intlDeliveryTime, setIntlDeliveryTime] = useState('4–7 business days');
  const [dispatchCity, setDispatchCity] = useState('');
  const [dispatchCountry, setDispatchCountry] = useState('');
  const [worldwideShipping, setWorldwideShipping] = useState(false);
  const [countriesServed, setCountriesServed] = useState<string[]>([]);
  const [countrySearch, setCountrySearch] = useState('');
  const [partners, setPartners] = useState('');
  const [deliveryMethods, setDeliveryMethods] = useState<string[]>([
    'Door-to-Door Courier (DHL / FedEx / Aramex)'
  ]);
  const [packagingPolicy, setPackagingPolicy] = useState(
    'Sealed halal-compliant protective packaging with order invoice & tracking code.'
  );
  const [returnPolicy, setReturnPolicy] = useState(
    '7-day unopened return or replacement for damaged parcels.'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Private Payout Details (strictly stored in seller_profiles/{uid}/private/payout)
  const [paymentLink, setPaymentLink] = useState('');
  const [mobileMoneyProvider, setMobileMoneyProvider] = useState<string>(MOBILE_MONEY_PROVIDERS[0]);
  const [mobileMoneyNumber, setMobileMoneyNumber] = useState('');
  const [otherPaymentDetails, setOtherPaymentDetails] = useState('');

  // Private Identity & Compliance (strictly stored in seller_profiles/{uid}/private/compliance)
  const [legalFullName, setLegalFullName] = useState('');
  const [governmentIdType, setGovernmentIdType] = useState('National ID');
  const [governmentIdLast4, setGovernmentIdLast4] = useState('');
  const [businessRegistration, setBusinessRegistration] = useState('');
  const [taxId, setTaxId] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [halalPledgeAccepted, setHalalPledgeAccepted] = useState(false);
  const [termsOfSaleAccepted, setTermsOfSaleAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (existingProfile) {
      setStoreName(existingProfile.storeName || '');
      setPrimaryAisle(existingProfile.primaryAisle || SUPERMARKET_AISLES[0]);
      setWhatsappNumber(existingProfile.whatsappNumber || '');
      setHowOrdersMade(existingProfile.howOrdersMade || '');
      setConfirmationSla(existingProfile.confirmationSla || 'Within 2 hours');
      setPrepTime(existingProfile.prepTime || 'Same day / Within 24 hours');
      setLocalDeliveryTime(existingProfile.localDeliveryTime || '1–2 business days');
      setIntlDeliveryTime(existingProfile.intlDeliveryTime || '4–7 business days');
      setDispatchCity(existingProfile.dispatchCity || '');
      setDispatchCountry(existingProfile.dispatchCountry || '');
      setWorldwideShipping(Boolean(existingProfile.worldwideShipping));
      setCountriesServed(existingProfile.countriesServed || []);
      setPartners(existingProfile.partners || '');
      setDeliveryMethods(
        existingProfile.deliveryMethods?.length
          ? existingProfile.deliveryMethods
          : ['Door-to-Door Courier (DHL / FedEx / Aramex)']
      );
      setPackagingPolicy(
        existingProfile.packagingPolicy ||
          'Sealed halal-compliant protective packaging with order invoice & tracking code.'
      );
      setReturnPolicy(
        existingProfile.returnPolicy ||
          '7-day unopened return or replacement for damaged parcels.'
      );
      setHalalPledgeAccepted(Boolean(existingProfile.halalPledgeAccepted));
      setTermsOfSaleAccepted(
        Boolean(
          existingProfile.termsOfSaleAccepted &&
            existingProfile.termsOfSaleVersion === TERMS_OF_SALE_VERSION
        )
      );
    } else if (currentUser?.displayName) {
      setStoreName(`${currentUser.displayName}'s Halal Market`);
    }

    const uid = auth.currentUser?.uid || currentUser?.uid;
    if (uid) {
      const localPayout = getLocalSellerPayout(uid);
      if (localPayout) {
        setPaymentLink(localPayout.paymentLink || '');
        setMobileMoneyProvider(localPayout.mobileMoneyProvider || MOBILE_MONEY_PROVIDERS[0]);
        setMobileMoneyNumber(localPayout.mobileMoneyNumber || '');
        setOtherPaymentDetails(localPayout.otherPaymentDetails || '');
      }
      loadSellerPayout(uid).then((remote) => {
        if (!remote) return;
        setPaymentLink(remote.paymentLink || '');
        setMobileMoneyProvider(remote.mobileMoneyProvider || MOBILE_MONEY_PROVIDERS[0]);
        setMobileMoneyNumber(remote.mobileMoneyNumber || '');
        setOtherPaymentDetails(remote.otherPaymentDetails || '');
      });

      const localComp = getLocalSellerCompliance(uid);
      if (localComp) {
        setLegalFullName(localComp.legalFullName || '');
        setGovernmentIdType(localComp.governmentIdType || 'National ID');
        setGovernmentIdLast4(localComp.governmentIdLast4 || '');
        setBusinessRegistration(localComp.businessRegistration || '');
        setTaxId(localComp.taxId || '');
        setEmergencyPhone(localComp.emergencyPhone || '');
      }
      loadSellerCompliance(uid).then((remote) => {
        if (!remote) return;
        setLegalFullName(remote.legalFullName || '');
        setGovernmentIdType(remote.governmentIdType || 'National ID');
        setGovernmentIdLast4(remote.governmentIdLast4 || '');
        setBusinessRegistration(remote.businessRegistration || '');
        setTaxId(remote.taxId || '');
        setEmergencyPhone(remote.emergencyPhone || '');
      });
    }
  }, [isOpen, existingProfile, currentUser?.displayName, currentUser?.uid]);

  if (!isOpen) return null;

  const toggleCountry = (country: string) => {
    if (country === 'Worldwide') {
      const next = !worldwideShipping;
      setWorldwideShipping(next);
      if (next) {
        setCountriesServed((prev) => (prev.includes('Worldwide') ? prev : ['Worldwide', ...prev]));
      } else {
        setCountriesServed((prev) => prev.filter((c) => c !== 'Worldwide'));
      }
      return;
    }
    setCountriesServed((prev) =>
      prev.includes(country) ? prev.filter((c) => c !== country) : [...prev, country]
    );
  };

  const filteredCountries = countrySearch.trim()
    ? SHIPPING_COUNTRIES_CATALOG.filter((c) =>
        c.toLowerCase().includes(countrySearch.trim().toLowerCase())
      )
    : SHIPPING_COUNTRIES_CATALOG;

  const toggleDeliveryMethod = (method: string) => {
    setDeliveryMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trialState = getSellerTrialState({
      uid: auth.currentUser?.uid || currentUser?.uid,
      isPremium: isPaidPremium,
      isAdmin,
      sellerCompletedAt: existingProfile?.completedAt,
    });
    if (!trialState.isEligibleSeller && !trialState.canStartTrial) {
      setErrorMsg('Your 7-day free seller trial has ended. Upgrade to Sanctuary Pass to keep selling.');
      return;
    }
    if (!isPaidPremium && !isAdmin && trialState.canStartTrial) {
      startSellerTrial(auth.currentUser?.uid || currentUser?.uid);
    }
    if (storeName.trim().length < 2) {
      setErrorMsg('Please enter your Storefront Name (minimum 2 characters).');
      return;
    }
    if (!whatsappNumber.trim()) {
      setErrorMsg('Please enter a WhatsApp or direct store contact number for buyer orders.');
      return;
    }
    if (howOrdersMade.trim().length < 10) {
      setErrorMsg('Please describe how orders are made and processed in your store (at least 10 characters).');
      return;
    }
    if (!dispatchCity.trim() || !dispatchCountry.trim()) {
      setErrorMsg('Please enter your Dispatch Hub City and Country.');
      return;
    }
    const effectiveCountries = worldwideShipping
      ? Array.from(new Set(['Worldwide', ...countriesServed]))
      : countriesServed;

    if (effectiveCountries.length === 0) {
      setErrorMsg('Please select at least one country you can sell and deliver to (or choose Worldwide).');
      return;
    }
    if (deliveryMethods.length === 0) {
      setErrorMsg('Please select at least one fulfillment method showing how goods reach a buyer.');
      return;
    }
    if (!halalPledgeAccepted) {
      setErrorMsg('Please confirm the Halal & truthfulness pledge before opening your store.');
      return;
    }
    if (!termsOfSaleAccepted) {
      setErrorMsg(`Please accept the Terms & Conditions of Sale (${TERMS_OF_SALE_VERSION}) to continue.`);
      return;
    }

    const uid = auth.currentUser?.uid || currentUser?.uid || `seller_${Date.now()}`;
    const nowIso = new Date().toISOString();

    const profile: SellerProfile = {
      userId: uid,
      sellerId: uid,
      sellerName: currentUser?.displayName || 'Verified Seller',
      storeName: storeName.trim().slice(0, 160),
      primaryAisle,
      whatsappNumber: whatsappNumber.trim().slice(0, 40),
      howOrdersMade: howOrdersMade.trim(),
      confirmationSla,
      prepTime,
      localDeliveryTime,
      intlDeliveryTime,
      worldwideShipping,
      countriesServed: effectiveCountries,
      dispatchCity: dispatchCity.trim(),
      dispatchCountry: dispatchCountry.trim(),
      partners: partners.trim() || '',
      deliveryMethods,
      packagingPolicy: packagingPolicy.trim(),
      returnPolicy: returnPolicy.trim(),
      verifiedPremium: Boolean(isPaidPremium || isAdmin),
      halalPledgeAccepted: true,
      halalPledgeAcceptedAt: existingProfile?.halalPledgeAcceptedAt || nowIso,
      termsOfSaleAccepted: true,
      termsOfSaleAcceptedAt:
        existingProfile?.termsOfSaleVersion === TERMS_OF_SALE_VERSION &&
        existingProfile?.termsOfSaleAcceptedAt
          ? existingProfile.termsOfSaleAcceptedAt
          : nowIso,
      termsOfSaleVersion: TERMS_OF_SALE_VERSION,
      verificationStatus: existingProfile?.verificationStatus || 'pending',
      completedAt: existingProfile?.completedAt || nowIso,
      updatedAt: nowIso
    };

    setIsSaving(true);
    try {
      try {
        localStorage.setItem(`sanctuary_seller_profile_${uid}`, JSON.stringify(profile));
      } catch {}

      if (auth.currentUser && !uid.startsWith('local_') && !uid.startsWith('rest_') && !uid.startsWith('guest_')) {
        // NEVER let a free seller trial write isPremium: true — only genuinely paid Premium accounts sync that flag.
        if (isPaidPremium) {
          await setDoc(
            doc(db, 'users', auth.currentUser.uid),
            {
              uid: auth.currentUser.uid,
              isPremium: true,
              subscriptionExpired: false,
              updatedAt: serverTimestamp()
            },
            { merge: true }
          ).catch(() => {});
        }

        await setDoc(
          doc(db, 'seller_profiles', auth.currentUser.uid),
          buildFirestoreSellerPayload(auth.currentUser.uid, profile)
        );
      }

      // Save payment link / mobile money / other payout details privately
      const payoutPayload: SellerPayoutDetails = {
        userId: uid,
        paymentLink: paymentLink.trim(),
        mobileMoneyProvider,
        mobileMoneyNumber: mobileMoneyNumber.trim(),
        otherPaymentDetails: otherPaymentDetails.trim()
      };
      await saveSellerPayout(uid, payoutPayload);

      // Save private identity & compliance details isolated from public storefront
      if (legalFullName.trim() || governmentIdLast4.trim() || businessRegistration.trim() || taxId.trim() || emergencyPhone.trim()) {
        const compliancePayload: SellerComplianceRecord = {
          legalFullName: legalFullName.trim(),
          governmentIdType,
          governmentIdLast4: governmentIdLast4.trim(),
          businessRegistration: businessRegistration.trim(),
          taxId: taxId.trim(),
          emergencyPhone: emergencyPhone.trim(),
          complianceStatus: 'pending',
        };
        await saveSellerCompliance(uid, compliancePayload);
      }

      onCompleted(profile);
    } catch (err: any) {
      console.error('Failed to save seller profile:', err);
      setErrorMsg(
        err?.message?.includes('permission')
          ? 'Please confirm your Premium account is active and signed in cleanly, then try saving again.'
          : 'Could not save seller questionnaire right now. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isPage = variant === 'page';

  const formContent = (
    <form
      onSubmit={handleSubmit}
      className={
        isPage
          ? 'p-5 sm:p-8 space-y-7'
          : 'overflow-y-auto p-5 sm:p-7 space-y-6 no-scrollbar'
      }
    >
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 flex items-start gap-2.5">
              <ClipboardCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Complete this supermarket fulfillment questionnaire once to unlock your verified seller storefront. Buyers will see your exact order workflow, dispatch times, delivery countries, and optional partners before placing orders.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-200 flex items-center gap-2">
                <AlertCircle size={15} className="text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Section 1: Store Identity */}
            <div className="space-y-4">
              <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Store size={14} className="text-amber-400" />
                <span>1. Supermarket Storefront Identity</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Store / Brand Name *</label>
                  <input
                    required
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Al-Barakah Organic Mart"
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Primary Supermarket Aisle *</label>
                  <select
                    value={primaryAisle}
                    onChange={(e) => setPrimaryAisle(e.target.value)}
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white focus:border-amber-400 outline-none"
                  >
                    {SUPERMARKET_AISLES.map((aisle) => (
                      <option key={aisle} value={aisle}>
                        {aisle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-300">Store WhatsApp / Phone *</label>
                  <CountryPhoneInput
                    required
                    value={whatsappNumber}
                    onChange={setWhatsappNumber}
                    countryHintName={dispatchCountry}
                    placeholder="700 123 456"
                    ariaLabel="Store WhatsApp or phone number"
                    variant="dark"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Dispatch City *</label>
                  <input
                    required
                    type="text"
                    value={dispatchCity}
                    onChange={(e) => setDispatchCity(e.target.value)}
                    placeholder="e.g. Dubai / Kampala / London"
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Dispatch Country *</label>
                  <select
                    required
                    value={dispatchCountry}
                    onChange={(e) => setDispatchCountry(e.target.value)}
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-amber-400 outline-none cursor-pointer"
                  >
                    <option value="" className="bg-slate-950 text-slate-400">
                      Select dispatch country...
                    </option>
                    {dispatchCountry && !getCountryByName(dispatchCountry) && (
                      <option value={dispatchCountry} className="bg-slate-950 text-white">
                        {dispatchCountry}
                      </option>
                    )}
                    {WORLD_COUNTRY_NAMES.map((country) => (
                      <option key={country} value={country} className="bg-slate-950 text-white">
                        {country}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: How Orders Are Made */}
            <div className="space-y-2.5 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Sparkles size={14} className="text-emerald-400" />
                  <span>2. How Orders Are Made & Processed *</span>
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    setHowOrdersMade(
                      '1. Buyer adds items to Supermarket Cart or contacts via WhatsApp.\n2. Store verifies item stock & weight within 2 hours.\n3. Order invoice & tracking ID issued prior to sealed dispatch.'
                    )
                  }
                  className="text-[10px] font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                >
                  Use Standard Template
                </button>
              </div>
              <textarea
                required
                rows={3}
                value={howOrdersMade}
                onChange={(e) => setHowOrdersMade(e.target.value)}
                placeholder="Explain step-by-step how a buyer places an order with you, how payment/stock is verified, and how order updates are shared..."
                className="w-full bg-black/50 border border-white/15 rounded-2xl p-3.5 text-xs text-white focus:border-amber-400 outline-none resize-none leading-relaxed"
              />
            </div>

            {/* Section 3: Time-Bounds */}
            <div className="space-y-3 pt-3 border-t border-white/10">
              <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Clock size={14} className="text-sky-400" />
                <span>3. Time-Bounds & Fulfillment SLA *</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Order Confirmation Window</label>
                  <select
                    value={confirmationSla}
                    onChange={(e) => setConfirmationSla(e.target.value)}
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-amber-400 outline-none"
                  >
                    <option value="Within 30 minutes">Within 30 minutes</option>
                    <option value="Within 2 hours">Within 2 hours</option>
                    <option value="Within 6 hours">Within 6 hours</option>
                    <option value="Within 24 hours">Within 24 hours</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Packaging & Dispatch Prep Time</label>
                  <select
                    value={prepTime}
                    onChange={(e) => setPrepTime(e.target.value)}
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-amber-400 outline-none"
                  >
                    <option value="Instant (0s Digital)">Instant (0s Digital)</option>
                    <option value="Same day / Within 24 hours">Same day / Within 24 hours</option>
                    <option value="1–2 business days">1–2 business days</option>
                    <option value="3–5 business days (Made to order)">3–5 business days (Made to order)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Local Delivery Time-Bound</label>
                  <input
                    type="text"
                    value={localDeliveryTime}
                    onChange={(e) => setLocalDeliveryTime(e.target.value)}
                    placeholder="e.g. Same day or 1–2 business days"
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">International Delivery Time-Bound</label>
                  <input
                    type="text"
                    value={intlDeliveryTime}
                    onChange={(e) => setIntlDeliveryTime(e.target.value)}
                    placeholder="e.g. 4–7 business days air freight"
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Countries Served */}
            <div className="space-y-3 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Globe size={14} className="text-emerald-400" />
                  <span>4. Countries You Can Sell & Ship To *</span>
                </h4>
                <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                  {worldwideShipping ? 'Worldwide' : `${countriesServed.length} selected`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder={`Search all ${WORLD_COUNTRY_NAMES.length} countries...`}
                  className="flex-1 min-h-[40px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-emerald-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => toggleCountry('Worldwide')}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                    worldwideShipping
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-white/5 text-slate-200 border-white/15 hover:border-white/30'
                  }`}
                >
                  🌍 Worldwide
                </button>
              </div>

              {countriesServed.filter((c) => c !== 'Worldwide').length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {countriesServed
                    .filter((c) => c !== 'Worldwide')
                    .map((country) => (
                      <button
                        key={`sel-${country}`}
                        type="button"
                        onClick={() => toggleCountry(country)}
                        className="min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        {country} ×
                      </button>
                    ))}
                </div>
              )}

              <div className="max-h-48 overflow-y-auto pr-1 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-black/30 p-2.5">
                {filteredCountries.map((country) => {
                  const selected =
                    country === 'Worldwide' ? worldwideShipping : countriesServed.includes(country);
                  return (
                    <button
                      key={country}
                      type="button"
                      onClick={() => toggleCountry(country)}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                          : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {country === 'Worldwide' ? '🌍 Worldwide' : country}
                    </button>
                  );
                })}
                {filteredCountries.length === 0 && (
                  <p className="text-xs text-slate-400 py-2 px-1">
                    No country matches "{countrySearch}".
                  </p>
                )}
              </div>
            </div>

            {/* Section 5: Partners (Optional) */}
            <div className="space-y-2 pt-3 border-t border-white/10">
              <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Users size={14} className="text-purple-400" />
                <span>5. Suppliers, Co-Vendors or Courier Partners (Optional)</span>
              </h4>
              <input
                type="text"
                value={partners}
                onChange={(e) => setPartners(e.target.value)}
                placeholder="Optional: e.g. Aramex Global, Madinah Date Farms Cooperative, Local Rider Fleet..."
                className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white focus:border-purple-400 outline-none"
              />
            </div>

            {/* Section 6: How Goods Reach Buyers */}
            <div className="space-y-3 pt-3 border-t border-white/10">
              <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Truck size={14} className="text-amber-400" />
                <span>6. How Goods Reach the Buyer *</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DELIVERY_CHANNELS.map((channel) => {
                  const active = deliveryMethods.includes(channel);
                  return (
                    <button
                      key={channel}
                      type="button"
                      onClick={() => toggleDeliveryMethod(channel)}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-left text-xs font-bold border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-400/20 text-amber-200 border-amber-400/50'
                          : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <span className="leading-snug">{channel}</span>
                      {active && <CheckCircle2 size={15} className="text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                    <MapPin size={12} className="text-emerald-400" /> Packaging & Handover Standard
                  </label>
                  <input
                    type="text"
                    value={packagingPolicy}
                    onChange={(e) => setPackagingPolicy(e.target.value)}
                    className="w-full min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Return & Replacement Policy</label>
                  <input
                    type="text"
                    value={returnPolicy}
                    onChange={(e) => setReturnPolicy(e.target.value)}
                    className="w-full min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 7: Private Payment & Payout Details (Unlocked Only After 2-Way Delivery Confirmation) */}
            <div className="space-y-3 pt-4 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-2">
                  <Wallet size={14} className="text-emerald-400" />
                  <span>7. Payment &amp; Payout Details</span>
                </h4>
                <span className="text-[11px] text-emerald-300 flex items-center gap-1">
                  <Lock size={11} />
                  <span>Unlocked after 2-way delivery confirmation</span>
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Add your payment link, mobile money number, or any other method you accept. These details stay private and only appear to a buyer after <strong className="text-slate-200">you confirm the package is delivered</strong> and <strong className="text-slate-200">the buyer confirms it is received</strong>.
              </p>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
                    <Link2 size={12} className="text-amber-400" />
                    <span>Payment link (PayPal, Stripe, Flutterwave, Paystack, Wise, etc.)</span>
                  </label>
                  <input
                    type="text"
                    value={paymentLink}
                    onChange={(e) => setPaymentLink(e.target.value)}
                    placeholder="https://paypal.me/yourstore or any checkout link"
                    className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white focus:border-emerald-400 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
                      <Smartphone size={12} className="text-emerald-400" />
                      <span>Mobile money / transfer provider</span>
                    </label>
                    <select
                      value={mobileMoneyProvider}
                      onChange={(e) => setMobileMoneyProvider(e.target.value)}
                      className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white focus:border-emerald-400 outline-none"
                    >
                      {MOBILE_MONEY_PROVIDERS.map((provider) => (
                        <option key={provider} value={provider}>
                          {provider}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-slate-300">
                      Mobile money number / account
                    </label>
                    <input
                      type="text"
                      value={mobileMoneyNumber}
                      onChange={(e) => setMobileMoneyNumber(e.target.value)}
                      placeholder="e.g. +256 770 123 456"
                      className="w-full min-h-[44px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white font-mono focus:border-emerald-400 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-slate-300">
                    Other payment instructions (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={otherPaymentDetails}
                    onChange={(e) => setOtherPaymentDetails(e.target.value)}
                    placeholder="Account name, bank transfer / IBAN, Cash App tag, or anything else buyers need when paying..."
                    className="w-full bg-black/50 border border-white/15 rounded-xl p-3 text-xs text-white focus:border-emerald-400 outline-none resize-none leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* Section 8 & 9: Private Identity & Business Registration */}
            <div className="space-y-3 pt-4 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-2">
                  <ShieldCheck size={14} className="text-sky-400" />
                  <span>8. Identity &amp; 9. Business Details (Private)</span>
                </h4>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Lock size={11} /> Never shown to buyers
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={legalFullName}
                  onChange={(e) => setLegalFullName(e.target.value)}
                  placeholder="Legal full name / owner"
                  className="w-full min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  value={businessRegistration}
                  onChange={(e) => setBusinessRegistration(e.target.value)}
                  placeholder="Business registration no. (optional)"
                  className="w-full min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white outline-none focus:border-sky-400"
                />
                <select
                  value={governmentIdType}
                  onChange={(e) => setGovernmentIdType(e.target.value)}
                  className="w-full min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3 text-xs text-white outline-none focus:border-sky-400"
                >
                  <option value="National ID">National ID</option>
                  <option value="Passport">Passport</option>
                  <option value="Business License">Business License</option>
                  <option value="Driver License">Driver License</option>
                </select>
                <input
                  type="text"
                  maxLength={4}
                  value={governmentIdLast4}
                  onChange={(e) => setGovernmentIdLast4(e.target.value)}
                  placeholder="Last 4 digits of ID (for verification)"
                  className="w-full min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs font-mono text-white outline-none focus:border-sky-400"
                />
              </div>
            </div>

            {/* Section 10: Tax & Emergency Contact */}
            <div className="space-y-3 pt-4 border-t border-white/10">
              <h4 className="text-xs font-semibold text-white">
                10. Tax &amp; Emergency Compliance Contact (Private)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="Tax ID / TIN (optional)"
                  className="w-full min-h-[42px] bg-black/50 border border-white/15 rounded-xl px-3.5 text-xs text-white outline-none focus:border-emerald-400"
                />
                <CountryPhoneInput
                  value={emergencyPhone}
                  onChange={setEmergencyPhone}
                  countryHintName={dispatchCountry}
                  placeholder="Emergency compliance phone"
                  ariaLabel="Emergency compliance phone"
                  variant="dark"
                />
              </div>
            </div>

            {/* Section 11: Halal & Truthfulness Pledge */}
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <h4 className="text-xs font-semibold text-white">
                11. Halal &amp; Truthfulness Pledge *
              </h4>
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={halalPledgeAccepted}
                  onChange={(e) => setHalalPledgeAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-emerald-400 shrink-0 cursor-pointer"
                />
                <span className="leading-relaxed">
                  I pledge that all goods and digital items I list are Halal, genuine, accurately priced, and lawfully owned.
                </span>
              </label>
            </div>

            {/* Section 12: Terms & Conditions of Sale */}
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-xs font-semibold text-white">
                  12. Terms &amp; Conditions of Sale ({TERMS_OF_SALE_VERSION}) *
                </h4>
                <button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="text-xs font-semibold text-amber-400 hover:underline cursor-pointer"
                >
                  Read full agreement
                </button>
              </div>
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsOfSaleAccepted}
                  onChange={(e) => setTermsOfSaleAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-amber-400 shrink-0 cursor-pointer"
                />
                <span className="leading-relaxed">
                  I agree to the Habibi Shop Terms &amp; Conditions of Sale ({TERMS_OF_SALE_VERSION}), including zero-fraud rules, permanent suspension, and referral to authorities for apprehension on violation.
                </span>
              </label>
            </div>

            {/* Submit Bar */}
            <div className="pt-5 border-t border-white/10 flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={onClose}
                className="sm:w-44 min-h-[46px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                type="submit"
                disabled={isSaving || (!isPremiumUser && !isAdmin)}
                className="flex-1 min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle2 size={17} />
                <span>
                  {isSaving
                    ? 'Saving seller profile...'
                    : existingProfile
                      ? 'Save store profile updates'
                      : 'Complete verification & open store'}
                </span>
              </button>
            </div>
          </form>
  );

  if (isPage) {
    return (
      <div className="w-full rounded-2xl bg-slate-900/75 border border-white/10 shadow-2xl overflow-hidden">
        {formContent}
        <SellerTermsOfSaleModal
          isOpen={showTermsModal}
          onClose={() => setShowTermsModal(false)}
          alreadyAccepted={termsOfSaleAccepted}
          acceptedVersion={termsOfSaleAccepted ? TERMS_OF_SALE_VERSION : undefined}
          onAccept={() => {
            setTermsOfSaleAccepted(true);
            setShowTermsModal(false);
          }}
        />
      </div>
    );
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[140] flex items-center justify-center p-3 sm:p-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/85 backdrop-blur-xl"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          className="relative w-full max-w-2xl bg-slate-950 border border-amber-500/35 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-white/10 bg-gradient-to-r from-amber-500/10 via-slate-900 to-emerald-500/10 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                <Store size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                  <ShieldCheck size={13} /> Verified Store Setup
                </p>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  {existingProfile ? 'Update Store & Fulfillment Profile' : 'Seller Onboarding'}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Close seller questionnaire"
            >
              <X size={18} />
            </button>
          </div>

          {formContent}
        </motion.div>
      </div>
      <SellerTermsOfSaleModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        alreadyAccepted={termsOfSaleAccepted}
        acceptedVersion={termsOfSaleAccepted ? TERMS_OF_SALE_VERSION : undefined}
        onAccept={() => {
          setTermsOfSaleAccepted(true);
          setShowTermsModal(false);
        }}
      />
    </AnimatePresence>
  );
};
