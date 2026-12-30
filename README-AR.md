# قرآني — المشروع الشامل النظيف (أندرويد + iOS + Netlify)

**تطوير:** `@Ademgames29` · **واتساب:** `0796163704` · **البريد:** `wahabdjaoud@gmail.com`

## مسار أندرويد (APK مباشر خارج المتاجر)
- الملف الموحّد: **`qurani-android.apk`** + بصمة التحقق **`qurani-android.apk.sha256`**.
- ملف التوقيع المرفق: `android-project/qurani.keystore` (`alias: qurani`، كلمة المرور الافتراضية: `qurani1234`، صالح حتى 2054).
- يعمل البناء تلقائياً في **GitHub Actions** (`.github/workflows/build-android-apk.yml`) **بدون الحاجة لأي Secrets إجبارية**.
- اختيارياً، لتخصيص مفتاح توقيع خاص بك، أضف هذه الأسرار في `Settings → Secrets and variables → Actions`:
  - `QURANI_KEYSTORE_BASE64` (محتوى ملف keystore بصيغة base64)
  - `QURANI_KS_PASS` (كلمة مرور الـ keystore)
  - `QURANI_KEY_ALIAS` (اسم الـ alias)
  - `QURANI_KEY_PASS` (كلمة مرور المفتاح)

## مسار آيفون (iOS)
- **المسار الأسهل لجميع الزوار:** Safari PWA («إضافة إلى الشاشة الرئيسية») عبر `public/manifest.json` و`public/sw.js`.
- **مسار التطبيق الأصلي وودجت WidgetKit:** شغّل `.github/workflows/build-ios-ipa.yml` لاستخراج `Qurani-unsigned.ipa` وتثبيته عبر AltStore / SideStore / Sideloadly (تقيّد Apple التثبيت المباشر لـ `.ipa` من المتصفح).

## النشر على Netlify
- استخدم محتويات **`public/qurani-netlify-ready.zip`** وارفعها إلى **Deploys** في نفس موقعك على Netlify.
- بعد انتهاء بناء الأندرويد في GitHub Actions، ضع **`qurani-android.apk`** و**`qurani-android.apk.sha256`** داخل مجلد Netlify بجانب `index.html`.
