# تحويل «قرآني» إلى تطبيق iOS رسمي عبر Capacitor و Xcode / TestFlight

التطبيق جاهز للعمل فورًا كتطبيق ويب تقدمي (**PWA**) على Safari في أجهزة iPhone و iPad (مشاركة ← إضافة إلى الشاشة الرئيسية).

وإذا أردت لاحقًا رفعه إلى **TestFlight** أو **App Store** كملف iOS رسمي باستخدام `capacitor.config.json`:

```bash
# 1. تثبيت Capacitor وحزمة iOS
npm install @capacitor/core @capacitor/cli @capacitor/ios

# 2. بناء ملفات الويب الإنتاجية داخل مجلد dist
npm run build

# 3. إضافة مشروع iOS ومزامنته
npx cap add ios
npx cap sync ios

# 4. فتح المشروع في Xcode (يتطلب جهاز Mac)
npx cap open ios
```

داخل **Xcode**:
1. اختر **Signing & Capabilities** وحدد حساب Apple Developer الخاص بك (`Team`).
2. اضبط المعرّف `com.qurani.smartlock.app` (موجود مسبقًا في `capacitor.config.json`).
3. للتجربة على الآيفون المتصل اضغط **Run**، وللرفع إلى **TestFlight / App Store** اختر **Product ← Archive**.
