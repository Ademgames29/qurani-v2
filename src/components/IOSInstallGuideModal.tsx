import React from 'react';
import { Share, PlusSquare, CheckCircle2, X, WifiOff } from 'lucide-react';

interface IOSInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IOSInstallGuideModal: React.FC<IOSInstallGuideModalProps> = ({
  isOpen,
  onClose
}) => {
  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-3 sm:p-4 safe-pb"
      role="dialog"
      aria-modal="true"
      aria-label="تثبيت تطبيق قرآني على آيفون وآيباد"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-[#141F1B] border border-[#2C423A] p-5 text-[#ECF2EF] space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/apple-touch-icon.png"
              alt="أيقونة تطبيق قرآني"
              className="w-12 h-12 rounded-2xl border border-emerald-400/30 shrink-0"
            />
            <div>
              <h3 className="text-base font-bold text-white">تثبيت «قرآني» على جهازك</h3>
              <p className="text-xs text-[#9AB0A8]">يعمل بملء الشاشة عبر Safari في ثوانٍ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق دليل التثبيت"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-[#22332D] hover:bg-[#2B4039] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-3 border-t border-white/10 pt-3.5 text-sm text-[#DDEBE5]">
          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
              <Share className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-white text-xs">1. اضغط على زر المشاركة (Share)</div>
              <div className="text-[11px] text-[#9AB0A8] mt-0.5">ستجده في شريط Safari أسفل الشاشة (أو في الأعلى على iPad).</div>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
              <PlusSquare className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-white text-xs">2. اختر «إضافة إلى الشاشة الرئيسية»</div>
              <div className="text-[11px] text-[#9AB0A8] mt-0.5">مرّر القائمة للأسفل واضغط Add to Home Screen.</div>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-white text-xs">3. اضغط «إضافة» (Add)</div>
              <div className="text-[11px] text-[#9AB0A8] mt-0.5">سيظهر تطبيق «قرآني» على شاشتك الرئيسية ويعمل حتى بدون إنترنت.</div>
            </div>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1410] font-bold text-sm transition-colors"
        >
          حسناً، فهمت
        </button>
      </div>
    </div>
  );
};

interface OfflineBannerProps {
  isOnline: boolean;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ isOnline }) => {
  if (isOnline) return null;

  return (
    <div
      dir="rtl"
      role="status"
      className="fixed bottom-[max(4.5rem,calc(env(safe-area-inset-bottom,0px)+4rem))] left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] px-3.5 py-2 rounded-xl bg-amber-500 text-[#14120A] text-xs font-bold flex items-center justify-center gap-2 shadow-lg text-center leading-snug"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>وضع عدم الاتصال — الآيات والختمة تعمل محليًا</span>
    </div>
  );
};
