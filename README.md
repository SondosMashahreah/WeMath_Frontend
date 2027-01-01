# WE MATH | الواجهة

منصة رياضيات عربية للطالب والمعلم والأهل وفريق المحتوى. الواجهة React وVite وReact Router وThree.js. يوفر [الباك](https://github.com/SondosMashahreah/WeMath_Backend) الحسابات والبيانات الفعلية. لا يتضمن هذا المستودع قاعدة بيانات.

## التشغيل الأول

1. شغّل الباك على 127.0.0.1 بالمنفذ 8100 وفق README الخاص به. ضع المجلدين متجاورين. استخدم Node.js 24.15 أو أحدث من سلسلة 24 مع npm. راجع engines في package.json للبدائل.
2. افتح PowerShell داخل WeMath_Frontend وشغّل الأوامر التالية.

~~~powershell
node --version
npm ci
if (!(Test-Path .env.development.local)) { Copy-Item .env.example .env.development.local }
npm run dev -- --host localhost --port 5173 --strictPort
~~~

3. افتح [المنصة المحلية](http://localhost:5173). جرّب تسجيل طالب تجريبي ثم افتح كتابًا ودرسًا. راقب طلبات /api في Network. عند تغيير متغيرات Vite أعد تشغيل خادم التطوير.

إذا ظهرت صفحة سليمة دون بيانات افحص [اتصال القاعدة](http://127.0.0.1:8100/api/db-health) وVITE_API_BASE_URL وFRONTEND_URL. لا تضف /api إلى العنوان الأساسي. عند خطأ CORS قارن الأصل كاملًا بما فيه المنفذ. لا تفتح index.html مباشرة من القرص.

## الأدلة

- [دليل المستخدم](docs/USER_GUIDE.md) و[دليل الإدارة](https://github.com/SondosMashahreah/WeMath_Backend/blob/main/docs/ADMIN_GUIDE.md)
- [بنية الواجهة](docs/FRONTEND_GUIDE.md) و[مرجع API](https://github.com/SondosMashahreah/WeMath_Backend/blob/main/docs/API.md)
- [الاختبارات](docs/TESTING.md) و[النشر والرجوع](docs/DEPLOYMENT.md)
- [الأمان](SECURITY.md) و[المساهمة](CONTRIBUTING.md) و[التغييرات](CHANGELOG.md)
- [حالة الترخيص](LICENSE) و[جرد التبعيات](docs/THIRD_PARTY.md)
