import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  Camera,
  User as UserIcon,
  Info,
} from 'lucide-react';

export interface ProfileViewData {
  name: string;
  photoUrl?: string | null;
  email?: string;
  role?: string;
  isPremium?: boolean;
  hasanat?: number;
  joinedDate?: string;
  bio?: string;
  isCurrentUser?: boolean;
  onEditPhoto?: () => void;
}

interface ProfilePictureLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: ProfileViewData | null;
}

export default function ProfilePictureLightboxModal({
  isOpen,
  onClose,
  profile,
}: ProfilePictureLightboxModalProps) {
  const [expanded, setExpanded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);
  const [imageError, setImageError] = useState<boolean>(false);

  useEffect(() => {
    setExpanded(false);
    setZoomLevel(1);
    setRotation(0);
    setImageError(false);
    setImageLoaded(Boolean(profile?.photoUrl?.startsWith('data:')));
  }, [profile?.photoUrl, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (expanded) {
          setExpanded(false);
          setZoomLevel(1);
          setRotation(0);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, expanded, onClose]);

  if (!isOpen || !profile) return null;

  const initials = profile.name
    ? profile.name
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    : 'U';

  const hasPhoto = Boolean(profile.photoUrl && !imageError);
  const hasBio = Boolean(profile.bio && profile.bio.trim().length > 0);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.25, 0.75));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);
  const handleReset = () => {
    setZoomLevel(1);
    setRotation(0);
  };

  const handleDownload = () => {
    if (hasPhoto && profile.photoUrl) {
      const a = document.createElement('a');
      a.href = profile.photoUrl;
      a.download = `${(profile.name || 'profile').replace(/\s+/g, '_')}_profile.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <AnimatePresence>
      {!expanded ? (
        /* Clean Profile View matching reference screenshot */
        <div
          id="profile-picture-lightbox"
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-brand-depth text-slate-900 dark:text-app-text shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden"
          >
            {/* Simple Top Header */}
            <div className="px-4 py-3.5 flex items-center gap-3 border-b border-slate-200/80 dark:border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-700 dark:text-app-text transition-colors cursor-pointer"
                aria-label="Close profile"
              >
                <ArrowLeft size={20} />
              </button>
              <h3 className="text-base font-semibold tracking-tight">Profile</h3>
            </div>

            {/* Centered Circular Avatar */}
            <div className="pt-8 pb-7 px-6 flex justify-center">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (hasPhoto) setExpanded(true);
                  }}
                  aria-label={hasPhoto ? `Expand ${profile.name}'s profile picture` : profile.name}
                  className={`w-44 h-44 sm:w-48 sm:h-48 rounded-full overflow-hidden flex items-center justify-center bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 shadow-sm transition-transform ${
                    hasPhoto ? 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]' : 'cursor-default'
                  }`}
                >
                  {hasPhoto ? (
                    <img
                      src={profile.photoUrl!}
                      alt={profile.name}
                      onLoad={() => setImageLoaded(true)}
                      onError={() => setImageError(true)}
                      className={`w-full h-full object-cover select-none ${
                        imageLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-5xl font-bold text-emerald-700 dark:text-brand-primary select-none">
                      {initials}
                    </span>
                  )}
                </button>

                {profile.isCurrentUser && profile.onEditPhoto && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      profile.onEditPhoto!();
                    }}
                    aria-label={hasPhoto ? 'Change profile photo' : 'Upload profile photo'}
                    title={hasPhoto ? 'Change photo' : 'Upload photo'}
                    className="absolute bottom-2 right-2 w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg flex items-center justify-center transition-colors cursor-pointer ring-4 ring-white dark:ring-brand-depth"
                  >
                    <Camera size={20} />
                  </button>
                )}
              </div>
            </div>

            {/* Clean Name & About Rows */}
            <div className="px-6 pb-8 space-y-6">
              <div className="flex items-start gap-5">
                <UserIcon size={22} className="text-slate-500 dark:text-app-text-muted shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 border-b border-slate-100 dark:border-white/10 pb-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-app-text-muted">Name</p>
                  <p className="text-base font-medium text-slate-900 dark:text-app-text mt-0.5 break-words">
                    {profile.name}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-5">
                <Info size={22} className="text-slate-500 dark:text-app-text-muted shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-app-text-muted">About</p>
                  {hasBio ? (
                    <p className="text-base font-normal text-slate-800 dark:text-app-text/90 mt-0.5 leading-relaxed break-words">
                      {profile.bio}
                    </p>
                  ) : profile.isCurrentUser ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline mt-0.5 cursor-pointer"
                    >
                      Set About
                    </button>
                  ) : (
                    <p className="text-sm text-slate-400 dark:text-app-text-dim mt-0.5">
                      No about info
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        /* Expanded Full-Screen Image View (triggered by clicking the circular avatar) */
        <div
          id="profile-picture-expanded"
          data-keep-dark="true"
          className="fixed inset-0 z-[10001] flex flex-col bg-black/95 backdrop-blur-md"
          onClick={() => {
            setExpanded(false);
            setZoomLevel(1);
            setRotation(0);
          }}
        >
          {/* Top Bar */}
          <div
            className="px-4 py-3 flex items-center justify-between gap-3 bg-black/60 border-b border-white/10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  setZoomLevel(1);
                  setRotation(0);
                }}
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                aria-label="Back to profile"
              >
                <ArrowLeft size={20} />
              </button>
              <span className="text-sm sm:text-base font-semibold text-white truncate">
                {profile.name}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {hasPhoto && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
                  aria-label="Download photo"
                  title="Download"
                >
                  <Download size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
                aria-label="Close viewer"
                title="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Full Image Area */}
          <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden relative">
            <img
              src={profile.photoUrl!}
              alt={profile.name}
              onClick={(e) => e.stopPropagation()}
              style={{
                transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                transition: 'transform 0.2s ease-out',
              }}
              className="max-w-full max-h-full object-contain select-none rounded-lg shadow-2xl"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Compact Zoom & Rotate Controls */}
          <div
            className="pb-6 pt-2 flex justify-center shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
              <button
                type="button"
                onClick={handleZoomOut}
                className="p-2 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
                aria-label="Zoom out"
                title="Zoom out"
              >
                <ZoomOut size={18} />
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                className="p-2 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
                aria-label="Zoom in"
                title="Zoom in"
              >
                <ZoomIn size={18} />
              </button>
              <button
                type="button"
                onClick={handleRotate}
                className="p-2 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
                aria-label="Rotate clockwise"
                title="Rotate"
              >
                <RotateCw size={18} />
              </button>
              {(zoomLevel !== 1 || rotation !== 0) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
