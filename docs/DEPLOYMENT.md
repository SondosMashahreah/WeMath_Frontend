# نشر الواجهة الثابتة

| الإعداد | الإنتاج |
|---|---|
| الفرع | main |
| نوع الخدمة | Render Static Site |
| Publish Directory | dist |
| WM_ENV | production |
| WM_SITE_ORIGIN | https://wemath.onrender.com |
| VITE_API_BASE_URL | https://wemath-backend.onrender.com |
| WM_EXPECTED_API_HOST | wemath-backend.onrender.com |
| قاعدة الرجوع الأخيرة | المصدر /* والوجهة /wm-shell.html والإجراء Rewrite |

استخدم الأصول دون شرطة مائلة أخيرة. قيم VITE_ مكشوفة لكل متصفح. أمر البناء الأساسي npm ci && npm run build. إذا كنت تعتمد ختم الإصدار وops.release استخدم على Render بعد ضبط المتغيرات ووجود RENDER_GIT_COMMIT الكامل.

~~~sh
npm ci && node ops/site.mjs && npm run build && node ops/site.mjs stamp
~~~

في staging استخدم فرع staging وباكًا مستقلاً وWM_ENV=staging. لا تستخدم عنوان إنتاج مع بيانات تجريبية. ملفات SEO العامة تحتاج بناء production من main خارج المعاينات. في التطوير قد تظهر خريطة فارغة عمدًا.

## تحقق بعد النشر

1. قارن commit في Render مع GitHub. عند تفعيل الختم راجع /wm-release.json. غيّر متغيرات البناء قبل بناء جديد.
2. افتح /sitemap.xml و/robots.txt وتأكد من وجود روابط عامة فقط. راجع HTML الأولي لـ /workshops/ وعنوانه ورابط canonical. افحص /student/login بحثًا عن noindex. تحقق من أن الدخول المباشر للصفحات الخاصة يحمّل التطبيق. لا تعتمد على noindex لحماية الحسابات.
3. جرّب تسجيل الدخول وفتح درس وعرض مرفق. افحص ظهور تعليمات الاختبار ومنع Algo. تأكد من عدم تغيير تصميم الخلايا السداسية.
4. عند تعطل إصدار أعد نشر آخر commit متوافق مع API وأعد الفحوص نفسها. لا تغيّر قاعدة البيانات لحل مشكلة توجيه ثابت.

إذا ظهرت صفحة WE MATH عامة بدل عنوان مخصص، افحص الشرطة المائلة الأخيرة وملف index.html الخاص بالمسار وأولوية الملفات الثابتة قبل قاعدة الرجوع. قبول خريطة Google لا يضمن فهرسة كل رابط.
