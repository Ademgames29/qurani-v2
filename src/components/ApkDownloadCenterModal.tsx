import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Download,
  CheckCircle2,
  X,
  Copy,
  QrCode,
  Usb,
  Terminal,
  FolderArchive,
  FileCode2,
  Share,
  PlusSquare,
  Apple,
  CloudCog,
  Info,
  ExternalLink
} from 'lucide-react';

export type DownloadCenterTab = 'ios' | 'android';

interface ApkDownloadCenterModalProps {
  isOpen: boolean;
  initialTab?: DownloadCenterTab;
  canPromptNativeInstall: boolean;
  onClose: () => void;
  onTriggerNativeInstall: () => void;
}

export const ApkDownloadCenterModal: React.FC<ApkDownloadCenterModalProps> = ({
  isOpen,
  initialTab = 'ios',
  canPromptNativeInstall,
  onClose,
  onTriggerNativeInstall
}) => {
  const [activeTab, setActiveTab] = useState<DownloadCenterTab>(initialTab);
  const [downloadedArtifact, setDownloadedArtifact] = useState<string | null>(null);
  const [isDownloadingApk, setIsDownloadingApk] = useState<boolean>(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);
  const [isDownloadingIosZip, setIsDownloadingIosZip] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedDownloadPage, setCopiedDownloadPage] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setDownloadedArtifact(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const publicPhoneOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const sharedAppUrl = publicPhoneOrigin ? `${publicPhoneOrigin}/app.html?mobile=1` : '/app.html?mobile=1';
  const externalDownloadUrl = publicPhoneOrigin
    ? `${publicPhoneOrigin}/`
    : '/';

  const triggerBinaryDownload = async (
    endpoint: string,
    fileName: string,
    mimeType: string,
    onStart: () => void,
    onFinish: () => void,
    successMsg: string
  ) => {
    try {
      onStart();
      setDownloadProgress(35);
      const response = await fetch(endpoint, { cache: 'no-store' });
      if (!response.ok) throw new Error('Download failed');
      setDownloadProgress(80);
      const arrayBuffer = await response.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setDownloadProgress(100);
      onFinish();
      setDownloadedArtifact(successMsg);
    } catch {
      onFinish();
      const link = document.createElement('a');
      link.href = endpoint;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDirectIosZipDownload = () =>
    triggerBinaryDownload(
      '/qurani-ios-xcode-source.zip',
      'qurani-ios-xcode-source.zip',
      'application/zip',
      () => setIsDownloadingIosZip(true),
      () => setIsDownloadingIosZip(false),
      'تم تنزيل مشروع آبل الكامل (qurani-ios-xcode-source.zip) شامل مشروع Xcode وملف بناء IPA!'
    );

  const handleCopyExternalDownloadLink = async () => {
    try {
      await navigator.clipboard.writeText(externalDownloadUrl);
      setCopiedDownloadPage(true);
      setDownloadedArtifact('تم نسخ رابط صفحة التحميل الخارجية لمشاركته في أي مكان!');
      setTimeout(() => setCopiedDownloadPage(false), 3000);
    } catch {
      setDownloadedArtifact(`رابط صفحة التحميل: ${externalDownloadUrl}`);
    }
  };

  const handleDirectZipDownload = () =>
    triggerBinaryDownload(
      '/qurani-all-in-one-android-ios.zip',
      'qurani-all-in-one-android-ios.zip',
      'application/zip',
      () => setIsDownloadingZip(true),
      () => setIsDownloadingZip(false),
      'تم تنزيل ملف المشروع الشامل (qurani-all-in-one-android-ios.zip) شاملاً أندرويد وiOS وGitHub Actions!'
    );

  const handleDirectApkDownload = () =>
    triggerBinaryDownload(
      '/qurani-android.apk',
      'qurani-android.apk',
      'application/vnd.android.package-archive',
      () => setIsDownloadingApk(true),
      () => setIsDownloadingApk(false),
      'تم تنزيل ملف الأندرويد (qurani-android.apk) بنجاح! انقله لجوالك وثبته مباشرة.'
    );

  const handleDownloadUsbWindowsInstaller = () => {
    const batScript = `@echo off
chcp 65001 >nul
title تثبيت تطبيق قرآني مباشرة على الجوال عبر USB
echo ========================================================
echo   مثبّت تطبيق «قرآني» المباشر للجوال عبر كابل الـ USB
echo   الحزمة: com.qurani.smartlock.app (qurani-android.apk)
echo ========================================================
echo.
if exist "qurani-android.apk" (
  echo [1] تم العثور على ملف qurani-android.apk في نفس المجلد.
) else (
  echo [!] يرجى وضع ملف qurani-android.apk في نفس مجلد هذه الأداة.
)
echo.
where adb >nul 2>nul
if %ERRORLEVEL% EQU 0 (
  echo [2] جاري تثبيت qurani-android.apk على الجوال المتصل بالـ USB...
  adb install -r "qurani-android.apk"
  echo [3] جاري تشغيل تطبيق قرآني على شاشة الجوال...
  adb shell monkey -p com.qurani.smartlock.app -c android.intent.category.LAUNCHER 1
) else (
  echo [2] جاري فتح مجلد التنزيلات لنقل ملف qurani-android.apk إلى الجوال عبر كابل USB:
  echo     - انسخ ملف qurani-android.apk والصقه داخل ذاكرة الجوال (قسم Download).
  echo     - افتح تطبيق (ملفاتي / Files) في جوالك واضغط على qurani-android.apk ثم (تثبيت / Install).
  explorer.exe /select,"%~dp0qurani-android.apk"
)
echo.
pause
`;
    const blob = new Blob([batScript], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Install-Qurani-USB.bat';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedArtifact(
      'تم تنزيل أداة التثبيت عبر كابل الـ USB للكمبيوتر (Install-Qurani-USB.bat).'
    );
  };

  const handleCopyMobileLink = async () => {
    try {
      await navigator.clipboard.writeText(sharedAppUrl);
      setCopiedLink(true);
      setDownloadedArtifact('تم نسخ الرابط العام المباشر للجوال!');
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      setDownloadedArtifact(`رابط الجوال المباشر: ${sharedAppUrl}`);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label="مركز تحميل نسخ آبل iOS وأندرويد APK"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#141F1B] border border-[#2C423A] p-5 text-[#ECF2EF] space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-bold text-lg">
              ق
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-white">
                  مركز تحميل تطبيق «قرآني»
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 font-bold">
                  iOS + Android
                </span>
              </div>
              <p className="text-[11px] text-[#9AB0A8] font-mono-tabular">
                {activeTab === 'ios'
                  ? 'iOS Safari PWA · Xcode Capacitor'
                  : 'qurani-all-in-one-android-ios.zip · qurani-android.apk'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التحميل"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-[#22332D] hover:bg-[#2B4039] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Platform Switcher Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0D1412] border border-[#24362F]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('ios');
              setDownloadedArtifact(null);
            }}
            className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'ios'
                ? 'bg-white text-[#0D1412] shadow-sm'
                : 'text-[#9AB0A8] hover:text-white'
            }`}
          >
            <Apple className="w-4 h-4 shrink-0" />
            <span>آبل (iOS / iPhone)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('android');
              setDownloadedArtifact(null);
            }}
            className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'android'
                ? 'bg-emerald-500 text-[#0B1410] shadow-sm'
                : 'text-[#9AB0A8] hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>أندرويد (APK)</span>
          </button>
        </div>

        {/* Live Feedback Toast inside Modal */}
        {downloadedArtifact && (
          <div className="rounded-2xl bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-2.5 flex items-start gap-2 text-xs font-bold text-emerald-200 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{downloadedArtifact}</span>
          </div>
        )}

        {/* ================= APPLE / iOS TAB ================= */}
        {activeTab === 'ios' && (
          <div className="space-y-3.5">
            {/* iOS Card 1: Direct iOS Safari PWA Installation (Instant, Zero Extra Files) */}
            <div className="rounded-2xl bg-gradient-to-b from-[#1D352B] to-[#16241F] border border-emerald-500/40 p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Apple className="w-5 h-5 text-emerald-300 shrink-0" />
                  <span className="text-xs font-bold text-white">
                    التثبيت المباشر على iPhone و iPad (Safari PWA)
                  </span>
                </div>
                <span className="text-[10px] font-mono-tabular text-emerald-300 bg-black/30 px-2 py-0.5 rounded-lg shrink-0">
                  Standalone
                </span>
              </div>

              <p className="text-[11px] text-[#BDD3CA] leading-relaxed">
                التطبيق مهيأ بالكامل كتطبيق ويب تقدمي (<strong>PWA</strong>) رسمي لمتصفح <strong>Safari</strong>؛ يُثبّت بملء الشاشة على الشاشة الرئيسية دون أي ملفات خارجية ويعمل حتى مع ضعف أو انقطاع الإنترنت.
              </p>

              {/* Safari 3-Step Guide */}
              <div className="rounded-xl bg-black/25 border border-white/10 p-3 space-y-2 text-[11px] text-[#D2E2DB]">
                <div className="font-bold text-emerald-300 text-[11px]">
                  خطوات التثبيت في ثوانٍ عبر Safari:
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0">1</span>
                  <span className="flex items-center gap-1 flex-wrap">
                    اضغط زر <strong>المشاركة (Share)</strong>
                    <Share className="w-3.5 h-3.5 text-sky-300 inline" />
                    في شريط Safari.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0">2</span>
                  <span className="flex items-center gap-1 flex-wrap">
                    مرّر واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>
                    <PlusSquare className="w-3.5 h-3.5 text-sky-300 inline" />
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0">3</span>
                  <span>اضغط <strong>إضافة (Add)</strong> ليظهر تطبيق «قرآني» بملء الشاشة.</span>
                </div>
              </div>
            </div>

            {/* iOS Card 2: Optional Capacitor + Xcode Source ZIP */}
            <div className="rounded-2xl bg-gradient-to-b from-[#1F2730] to-[#141A21] border border-sky-400/40 p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderArchive className="w-5 h-5 text-sky-300 shrink-0" />
                  <span className="text-xs font-bold text-white">
                    اختياري: حزمة Capacitor و Xcode لـ TestFlight
                  </span>
                </div>
                <span className="text-[10px] font-mono-tabular text-sky-200 bg-black/30 px-2 py-0.5 rounded-lg shrink-0">
                  Xcode + Swift
                </span>
              </div>

              <p className="text-xs text-[#C7D6E5] leading-relaxed">
                للمطورين الراغبين لاحقًا في رفعه إلى <strong>TestFlight / App Store</strong>: يتضمن ملف <strong>qurani-ios-xcode-source.zip</strong> إعدادات <span className="font-mono-tabular">capacitor.config.json</span> ومشروع <span className="font-mono-tabular">ios-project/</span> ودليل <span className="font-mono-tabular">IOS-CAPACITOR-GUIDE.md</span>.
              </p>

              <button
                type="button"
                onClick={handleDirectIosZipDownload}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-100 text-[#0E141B] font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <FolderArchive className="w-4 h-4 shrink-0" />
                <span>
                  {isDownloadingIosZip
                    ? `جاري تنزيل الحزمة (${downloadProgress}%)...`
                    : 'تحميل مشروع Xcode و Capacitor (.ZIP)'}
                </span>
              </button>
            </div>

            {/* Honest Technical Note + How to build .IPA */}
            <div className="rounded-2xl bg-[#111916] border border-[#24362F] p-3.5 space-y-1.5 text-[11px] text-[#B6CCC3] leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-sky-300 text-xs">
                <CloudCog className="w-4 h-4 text-sky-400 shrink-0" />
                <span>كيف تستخرج ملف .IPA لتثبيته عبر Sideloadly أو AltStore؟</span>
              </div>
              <div className="flex items-start gap-1.5 text-amber-200/90 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2">
                <Info className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <span>
                  آبل تشترط نظام <strong>macOS / Xcode</strong> لترجمة وتوقيع ملف <span className="font-mono-tabular">.ipa</span>. لذلك جهّزنا لك ملف <strong>GitHub Actions</strong> داخل الـ ZIP يبني لك <span className="font-mono-tabular">Qurani-unsigned.ipa</span> سحابيًا مجانًا بدون جهاز Mac!
                </span>
              </div>
              <div>
                1. فك الضغط عن <strong>qurani-ios-xcode-source.zip</strong> وارفع المجلد إلى مستودع GitHub.
              </div>
              <div>
                2. من تبويب <strong>Actions</strong> شغّل <strong>Build iOS IPA (Qurani)</strong> وحمّل ملف <span className="font-mono-tabular text-sky-300">Qurani-unsigned.ipa</span>.
              </div>
              <div>
                3. ثبّته على الآيفون بدون App Store عبر <strong>AltStore</strong> أو <strong>SideStore</strong> أو <strong>Sideloadly</strong> — أو افتح <span className="font-mono-tabular text-sky-300">ios-project/QuraniApp.xcodeproj</span> مباشرة في Xcode.
              </div>
              <p className="text-[10px] text-amber-200/85 pt-1">
                تذكير: تقيّد Apple التثبيت المباشر لملفات <span className="font-mono-tabular">.ipa</span> من المتصفح، لذا التثبيت الأسهل لجميع الزوار هو عبر <strong>Safari (إضافة إلى الشاشة الرئيسية)</strong>.
              </p>
            </div>
          </div>
        )}

        {/* ================= ANDROID / APK TAB ================= */}
        {activeTab === 'android' && (
          <div className="space-y-3.5">
            {/* CARD 1: FULL EDITABLE SOURCE CODE ZIP */}
            <div className="rounded-2xl bg-gradient-to-b from-[#2B2618] to-[#1A1C16] border border-amber-500/45 p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderArchive className="w-5 h-5 text-amber-400" />
                  <span className="text-xs font-bold text-white">
                    ملف التطبيق كاملًا بصيغة ZIP للتعديل عليه
                  </span>
                </div>
                <span className="text-[10px] font-mono-tabular text-amber-300 bg-black/30 px-2 py-0.5 rounded-lg">
                  React + Android Java
                </span>
              </div>

              <p className="text-xs text-[#E2DEC9] leading-relaxed">
                يحتوي ملف <strong>qurani-all-in-one-android-ios.zip</strong> على جميع ملفات الكود المصدري القابلة للتعديل:
                واجهات (<span className="font-mono-tabular">src/components/</span>)، بيانات الآيات والقراء (<span className="font-mono-tabular">src/data/quranData.ts</span>)، مشروع الأندرويد الأصلي مع الـ 4 ويدجت وخدمة القفل (<span className="font-mono-tabular">android-project/</span>)، ومشروع iOS (<span className="font-mono-tabular">ios-project/</span>).
              </p>

              <button
                type="button"
                onClick={handleDirectZipDownload}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#14120A] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <FolderArchive className="w-5 h-5 shrink-0" />
                <span>
                  {isDownloadingZip
                    ? `جاري تنزيل ملف الـ ZIP (${downloadProgress}%)...`
                    : 'تحميل الحزمة الشاملة (qurani-all-in-one-android-ios.zip)'}
                </span>
              </button>
            </div>

            {/* CARD 2: Direct Compiled Native Android APK for USB Transfer */}
            <div className="rounded-2xl bg-gradient-to-b from-[#1D352B] to-[#172620] border border-emerald-500/40 p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Usb className="w-5 h-5 text-emerald-400" />
                  <span className="text-xs font-bold text-white">
                    نسخة الأندرويد الجاهزة للتثبيت المباشر (APK)
                  </span>
                </div>
                <span className="text-[10px] font-mono-tabular text-emerald-300 bg-black/30 px-2 py-0.5 rounded-lg">
                  Signed v1+v2
                </span>
              </div>

              <button
                type="button"
                onClick={handleDirectApkDownload}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1410] font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {isDownloadingApk
                    ? `جاري تنزيل الـ APK (${downloadProgress}%)...`
                    : 'تحميل ملف qurani-android.apk مباشرة'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleDownloadUsbWindowsInstaller}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Terminal className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>أداة التثبيت عبر USB (.bat)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (canPromptNativeInstall) {
                      onTriggerNativeInstall();
                    } else {
                      handleDirectApkDownload();
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>تثبيت فوري (WebAPK)</span>
                </button>
              </div>
            </div>

            {/* Guide for Editing the Project */}
            <div className="rounded-2xl bg-[#111916] border border-[#24362F] p-3.5 space-y-1.5 text-[11px] text-[#B6CCC3]">
              <div className="flex items-center gap-1.5 font-bold text-amber-300 text-xs">
                <FileCode2 className="w-4 h-4 text-amber-400" />
                <span>كيف تعدّل على ملفات التطبيق بعد فك الضغط عن الـ ZIP؟</span>
              </div>
              <div>
                1. فك الضغط عن <strong>qurani-all-in-one-android-ios.zip</strong> وافتح المجلد في <strong>VS Code</strong> أو <strong>Android Studio</strong>.
              </div>
              <div>
                2. لتعديل الواجهة والمؤقتات: افتح <span className="font-mono-tabular text-emerald-300">src/App.tsx</span> و<span className="font-mono-tabular text-emerald-300">src/components/</span>.
              </div>
              <div>
                3. لتعديل الآيات أو التفاسير أو القراء: افتح <span className="font-mono-tabular text-emerald-300">src/data/quranData.ts</span>.
              </div>
              <div>
                4. لتشغيل المشروع بعد التعديل: شغّل <span className="font-mono-tabular text-emerald-300">npm install &amp;&amp; npm run dev</span> أو شغّل <span className="font-mono-tabular text-emerald-300">android-project/build-apk.sh</span> لبناء ملف APK جديد.
              </div>
            </div>
          </div>
        )}

        {/* External Download Landing Page Card */}
        <div className="rounded-2xl bg-[#10241D] border border-emerald-400/40 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-emerald-200">
              صفحة التحميل الخارجية (للمشاركة مع الجميع)
            </span>
            <span className="text-[10px] font-mono-tabular text-emerald-300">/download.html</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <a
              href="/download.html"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1410] font-bold text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>فتح صفحة التحميل</span>
            </a>
            <button
              type="button"
              onClick={handleCopyExternalDownloadLink}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>{copiedDownloadPage ? 'تم نسخ الرابط!' : 'نسخ رابط التحميل'}</span>
            </button>
          </div>
          <a
            href="/qurani-netlify-ready.zip"
            download="qurani-netlify-ready.zip"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#071A17] font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FolderArchive className="w-3.5 h-3.5 shrink-0" />
            <span>تحميل حزمة النشر لـ Netlify (.ZIP)</span>
          </a>
          <p className="text-[10px] text-emerald-100/80 leading-relaxed text-center">
            فك الضغط أو اسحب ملف الـ ZIP مباشرة إلى{' '}
            <span className="font-mono-tabular text-teal-200">app.netlify.com/drop</span> للحصول على رابطك الخاص (iOS + APK) فوراً.
          </p>
        </div>

        {/* Shared Public QR Code */}
        <div className="rounded-2xl bg-[#1B2924] border border-[#2C4039] p-3 space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=8&data=${encodeURIComponent(
                  externalDownloadUrl
                )}`}
                alt="QR Code لصفحة تحميل تطبيق قرآني"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>

            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>امسح بكاميرا الآيفون أو الأندرويد للتحميل:</span>
              </div>
              <button
                type="button"
                onClick={handleCopyMobileLink}
                className="w-full min-h-[34px] px-3 py-1 rounded-xl bg-[#111A17] hover:bg-[#0D1412] border border-emerald-500/30 text-emerald-300 font-bold text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>{copiedLink ? 'تم نسخ رابط التطبيق!' : 'نسخ رابط فتح التطبيق'}</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-2xl bg-[#263831] hover:bg-[#30463E] text-white font-bold text-xs"
        >
          العودة لواجهة التطبيق
        </button>
      </div>
    </div>
  );
};
