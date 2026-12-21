// ملف الترجمة — عدّل أي نص هنا (ar = عربي، en = إنجليزي)
// في الـ HTML: data-i18n="المفتاح" للنص، data-i18n-ph="المفتاح" للـ placeholder
const GOVS = [
  ['cairo','القاهرة','Cairo'],['giza','الجيزة','Giza'],['alexandria','الإسكندرية','Alexandria'],['dakahlia','الدقهلية','Dakahlia'],
  ['sharqia','الشرقية','Sharqia'],['gharbia','الغربية','Gharbia'],['qalyubia','القليوبية','Qalyubia'],['menoufia','المنوفية','Menoufia'],
  ['beheira','البحيرة','Beheira'],['kafr_el_sheikh','كفر الشيخ','Kafr El Sheikh'],['damietta','دمياط','Damietta'],['port_said','بورسعيد','Port Said'],
  ['ismailia','الإسماعيلية','Ismailia'],['suez','السويس','Suez'],['fayoum','الفيوم','Fayoum'],['beni_suef','بني سويف','Beni Suef'],
  ['minya','المنيا','Minya'],['assiut','أسيوط','Assiut'],['sohag','سوهاج','Sohag'],['qena','قنا','Qena'],['luxor','الأقصر','Luxor'],
  ['aswan','أسوان','Aswan'],['red_sea','البحر الأحمر','Red Sea'],['new_valley','الوادي الجديد','New Valley'],['matrouh','مطروح','Matrouh'],
  ['north_sinai','شمال سيناء','North Sinai'],['south_sinai','جنوب سيناء','South Sinai'],
];

const DICT = {
  ar: {
    'nav.home':'الرئيسية','nav.about':'عن المنصة','nav.opps':'فرص الدعم','nav.exchange':'تبادل الكتب','nav.contact':'تواصل معنا',
    'nav.login':'تسجيل الدخول','nav.register':'إنشاء حساب','nav.lang':'English','nav.dashboard':'لوحتي','nav.logout':'تسجيل الخروج',
    'nav.install':'تحميل تطبيق سند',
    'nav.installHint':'التثبيت من قايمة المتصفح: افتح ⋮ فوق يمين ← «تثبيت التطبيق»، ولو مش موجودة اختار «إضافة إلى الشاشة الرئيسية».',
    'nav.installWait':'بنجهّز التثبيت…',
    'brand.tagline':'منصة الرعاية الاجتماعية للطلاب','footer.about':'عن المنصة','footer.contact':'تواصل معنا','footer.demo':'لوحات الأدوار التجريبية',
    'footer.project':'سَنَد · مشروع تخرج','footer.privacy':'خصوصية بيانات الطلاب',
    'common.all':'الكل','common.allTypes':'كل الأنواع','common.allGovs':'كل المحافظات','common.reset':'إعادة ضبط الفلاتر','common.count':'عدد النتائج:',
    'common.name':'الاسم','common.email':'البريد الإلكتروني','common.message':'رسالتك','common.send':'إرسال الرسالة','common.sent':'وصلتنا رسالتك. هنرد عليك قريب.',
    'common.empty':'مفيش نتائج دلوقتي.','common.gov':'المحافظة','common.type':'النوع','common.status':'الحالة','common.date':'التاريخ','common.notes':'ملاحظات',
    'common.delete':'حذف','common.save':'حفظ','common.sponsor':'الجهة الداعمة',
    'role.student':'طالب','role.sponsor':'الجهة الداعمة','role.investigator':'المستعلم الميداني','role.admin':'الإدارة',
    'type.scholarship':'منحة دراسية','type.expenses':'مصروفات دراسية','type.books':'كتب وأدوات','ex.book':'كتاب','ex.tool':'أدوات',
    'status.pending':'قيد المراجعة','status.verified':'تم التحقق','status.rejected':'لم يُعتمد التحقق','status.approved':'تمت الموافقة','status.declined':'تم الاعتذار','status.visited':'تمت الزيارة الميدانية',
    'err.login_required':'سجّل دخولك الأول.','err.invalid_credentials':'البريد أو كلمة المرور غير صحيحة.','err.role_mismatch':'نوع الحساب مش مطابق للبريد ده.',
    'err.email_taken':'البريد ده مسجّل قبل كده.','err.invalid_input':'راجع البيانات اللي كتبتها.','err.weak_password':'كلمة المرور لازم تكون ٨ أحرف على الأقل.',
    'err.forbidden':'مش مسموح لك بالعملية دي.','err.duplicate':'إنت قدّمت على الفرصة دي قبل كده.','err.not_found':'العنصر ده مش موجود.','err.server':'حصل خطأ. جرّب تاني.',

    'login.title':'تسجيل الدخول','login.note':'ادخل بحسابك لمتابعة طلباتك.','login.password':'كلمة المرور','login.hint':'٨ أحرف على الأقل.',
    'login.role':'نوع الحساب','login.submit':'دخول','login.first':'أول مرة تستخدم سَنَد؟','login.welcome':'أهلًا بيك في سَنَد.',
    'login.welcomeText':'تابع طلب دعم، أو افتح لوحة الدور اللي يناسبك.','demo.title':'استكشف لوحات الأدوار','demo.text':'افتح أي لوحة باستخدام حساب تجريبي.',
    'reg.title':'إنشاء حساب','reg.fullname':'الاسم الكامل','reg.password':'كلمة المرور الجديدة','reg.submit':'إنشاء حساب','reg.have':'عندك حساب؟',
    'reg.welcome':'ابدأ رحلتك مع سَنَد.','reg.welcomeText':'قدّم على طلب دعم، أو شارك كجهة داعمة.',

    'opps.eyebrow':'فرص الدعم','opps.title':'شوف إيه الدعم المناسب لك.','opps.lead':'استكشف المنح ودعم المصروفات والمستلزمات الدراسية. وتقدر تصفّي حسب نوع الدعم والمحافظة.',
    'opps.filter':'تصفية الفرص','opps.type':'نوع الدعم','opps.apply':'اطلب هذا الدعم','opps.applied':'تم إرسال طلبك. تابعه من لوحتك.',
    'opps.needStudent':'سجّل دخولك بحساب طالب عشان تقدّم على الدعم.','opps.noteAsk':'اكتب سبب احتياجك للدعم (اختياري):',
    'ex.eyebrow':'تبادل الكتب والأدوات','ex.title':'كتاب مستعمل، فرصة جديدة.','ex.lead':'اعرض كتبك وأدواتك الدراسية، أو ابحث عن مستلزمات يقدمها طلاب وجهات داعمة.',
    'ex.boxTitle':'عندك أدوات دراسية زيادة؟','ex.boxText':'أضف عرضك ليظهر في قائمة التبادل.','ex.add':'أضف عرضًا','ex.filter':'تصفية المستلزمات','ex.type':'نوع المستلزمات',
    'ex.itemName':'اسم الكتاب أو الأداة','ex.desc':'وصف العرض','ex.submit':'إضافة العرض','ex.added':'تمت إضافة عرضك.','ex.needLogin':'سجّل دخولك عشان تضيف عرضًا.','ex.by':'من',
    'contact.eyebrow':'تواصل معنا','contact.title':'إزاي نقدر نساعدك؟','contact.lead':'اكتب استفسارك عن الدعم أو الشراكة أو استخدام المنصة.','contact.form':'راسلنا',
    'contact.subject':'موضوع الرسالة','contact.pick':'اختر الموضوع','contact.s1':'استفسار عن الدعم','contact.s2':'شراكة كجهة داعمة','contact.s3':'مشكلة في المنصة','contact.s4':'أخرى',
    'contact.yourName':'اسمك','contact.write':'اكتب رسالتك هنا','contact.faq':'أسئلة شائعة',
    'faq.q1':'كيف أتابع طلب الدعم؟','faq.a1':'ادخل على لوحتك كطالب، وهتلاقي كل طلب مع حالته: قيد المراجعة، تم التحقق، أو تمت الموافقة.',
    'faq.q2':'كيف أشارك كجهة داعمة؟','faq.a2':'أنشئ حساب بنوع «الجهة الداعمة»، وبعدها أضف فرص الدعم من لوحتك وراجع الطلبات اللي تم التحقق منها.',
    'faq.q3':'هل يمكنني عرض كتاب للتبرع؟','faq.a3':'أكيد. ادخل على صفحة تبادل الكتب واضغط «أضف عرضًا».',

    'home.eyebrow':'منصة الرعاية الاجتماعية للطلاب','home.h1a':'كمل','home.h1b':'تعليمك','home.h1c':'في سَنَد',
    'home.lead':'بنوصّل الطلاب بفرص الدعم المناسبة، من المنح والمصروفات لحد الكتب والأدوات الدراسية، وبنساعدك تتابع طلبك خطوة بخطوة.',
    'home.ctaAsk':'اطلب دعمًا','home.ctaGive':'قدّم دعمًا','home.cardTitle':'متابعة طلب الدعم','home.cardSub':'مثال لحالة الطلب','home.cardBadge':'تم التحقق',
    'home.forStudents':'للطلبة','home.forStudentsText':'اكتشف فرص الدعم المتاحة','home.forSponsors':'للجهات الداعمة','home.forSponsorsText':'شارك بفرصة أو مساعدة عينية',
    'home.howEyebrow':'كيف يعمل سَنَد؟','home.howTitle':'من طلب الدعم إلى وصوله.','home.howLead':'تقدر تتابع طلبك وتعرف المرحلة اللي وصل لها من حسابك.','home.howBtn':'تعرّف على المنصة',
    'home.s1':'قدّم طلبك','home.s1t':'اختر نوع الدعم اللي تحتاجه وسجّل تفاصيل طلبك.','home.s2':'تابع التحقق','home.s2t':'يراجع منسّق معتمد في منطقتك بيانات الطلب ويتواصل معك إن لزم.',
    'home.s3':'تعرّف على الدعم المتاح','home.s3t':'بعد التحقق، تتابع الجهة الداعمة طلبك وتوفّر الفرص المناسبة لحالتك.',
    'home.pathsEyebrow':'مسارات الدعم','home.pathsTitle':'دعم يساعدك تحافظ على مسارك.','home.pathsLead':'من تكاليف الدراسة لاحتياجات اليوم في الجامعة.',
    'home.p1':'منحة دراسية','home.p2':'مصروفات دراسية','home.p3':'كتب وأدوات','home.contactBtn':'صفحة التواصل','home.contactLead':'كل ما يكون عندك سؤال عن طلب دعم أو فكرة للتعاون مع سَنَد.',
    'about.eyebrow':'عن سَنَد','about.title':'فرص تعليم أقرب لكل طالب.','about.lead':'سَنَد مشروع للرعاية الاجتماعية يربط الطلاب بالجهات الداعمة والمنسقين المحليين، ويسهّل التقديم ومتابعة الطلب.',
    'about.whoEyebrow':'أدوات المنصة','about.who':'مين بيشارك؟',
    'about.w1':'الطلاب','about.w1t':'يقدم الطالب طلب دعم للمنح أو المصروفات أو المستلزمات، ويتابع مراحل طلبه من لوحة التحكم.',
    'about.w2':'الجهات الداعمة','about.w2t':'تضيف الجمعيات والمؤسسات والأفراد فرص الدعم والمساهمات العينية.',
    'about.w3':'المستعلم الميداني','about.w3t':'يزورون الطلاب ميدانيًا ويسجلون تاريخ الزيارة وملاحظاتها ومستندها، والقرار للإدارة.',
    'about.w4':'إدارة المنصة','about.w4t':'تتابع الاعتمادات والطلبات والتقارير لتوجيه الدعم حسب الاحتياج.',
    'about.privEyebrow':'الخصوصية','about.privTitle':'بيانات الطالب أمانة.','about.priv1':'في النظام المتصل بالخادم، تُعرض بيانات الطلب للمخولين بالتحقق وتقديم الدعم بحسب صلاحياتهم، وتُستخدم الإحصائيات المجمعة لفهم الاحتياجات وتوجيه الفرص.',
    'about.ask':'اسأل عن المشروع',

    'dash.hello':'أهلًا،','dash.student':'لوحة الطالب','dash.sponsor':'لوحة الجهة الداعمة','dash.investigator':'لوحة المستعلم الميداني','dash.admin':'لوحة الإدارة',
    'dash.myRequests':'طلباتي','dash.noRequests':'لسه ما قدمتش على أي دعم.','dash.browse':'تصفّح فرص الدعم',
    'dash.toVerify':'طلبات التحقق','dash.studentCol':'الطالب','dash.verify':'تم التحقق','dash.reject':'رفض التحقق','dash.verifyNotes':'ملاحظات التحقق الميداني',
    'opp.pending':'بانتظار موافقة الإدارة','opp.approved':'معتمدة','opp.rejected':'مرفوضة','dash.oppStatus':'حالة الفرصة','dash.oppPendingNote':'الفرصة مش بتظهر للطلاب قبل موافقة الإدارة.','adm.approveOpp':'اعتماد','adm.rejectOpp':'رفض','stat.pendingOpps':'فرص بانتظار الموافقة',
    'dash.visitCol':'الزيارة الميدانية','dash.visitForm':'تسجيل زيارة ميدانية','dash.pickRequest':'الطلب','dash.visitDate':'تاريخ الزيارة','dash.visitNotes':'ملاحظات الزيارة',
    'dash.visitDoc':'مستند الزيارة (اختياري)','dash.saveVisit':'حفظ الزيارة','dash.visitSaved':'تم تسجيل الزيارة وإبلاغ الإدارة.','dash.myVisits':'الزيارات اللي سجلتها',
    'dash.notes':'ملاحظات','dash.openDoc':'فتح المستند','dash.awaitVisit':'لسه ما اتسجلتش زيارة','dash.noPending':'مفيش طلبات محتاجة زيارة حاليًا.',
    'dash.toDecide':'طلبات جاهزة لقرارك','dash.approve':'موافقة','dash.decline':'اعتذار','dash.myOpps':'فرص الدعم اللي أضفتها','dash.newOpp':'إضافة فرصة دعم',
    'dash.titleAr':'العنوان بالعربي','dash.titleEn':'العنوان بالإنجليزي','dash.descAr':'الوصف بالعربي','dash.descEn':'الوصف بالإنجليزي','dash.addOpp':'إضافة الفرصة','dash.oppAdded':'تمت إضافة الفرصة.',
    'apply.title':'طلب دعم','apply.fullName':'الاسم الكامل','apply.dob':'تاريخ الميلاد','apply.reason':'سبب احتياجك للدعم',
    'apply.docs':'مستندات الإثبات','apply.docsHint':'ارفع صورة أو PDF يوضّح حالتك: حتى ٥ ملفات، ٥ ميجا للملف.','apply.send':'إرسال الطلب',
    'err.invalid_name':'اكتب اسمك الكامل.','err.invalid_birth_date':'تاريخ الميلاد غير صحيح.','err.invalid_reason':'اكتب سبب احتياجك للدعم (١٠ أحرف على الأقل).',
    'err.reason_required':'سبب الرفض مطلوب.','err.invalid_visit_date':'تاريخ الزيارة غير صحيح.','err.invalid_visit_notes':'اكتب ملاحظات الزيارة (١٠ أحرف على الأقل).',
    'err.documents_required':'لازم ترفع مستند إثبات واحد على الأقل.','err.too_many_documents':'الحد الأقصى ٥ مستندات.','err.invalid_document':'نوع المستند غير مدعوم (PDF أو صورة).',
    'err.document_too_large':'حجم المستند أكبر من ٥ ميجا.','err.upload_failed':'فشل رفع المستند. جرّب تاني.',
    'notif.title':'إشعاراتك','notif.approved':'تمت الموافقة على طلبك:','notif.declined':'تم الاعتذار عن طلبك:','notif.rejected':'لم يُعتد التحقق من طلبك:',
    'notif.markRead':'تحديد الكل كمقروء','notif.empty':'مفيش إشعارات جديدة.','notif.unread':'جديد','notif.reason':'السبب:',
    'dash.fullName':'الاسم الكامل','dash.dob':'تاريخ الميلاد','dash.reason':'سبب الطلب','dash.docs':'المستندات','dash.noDocs':'لا يوجد',
    'common.cancel':'إلغاء',
    'dash.stats':'نظرة عامة','dash.users':'المستخدمون','dash.requests':'كل الطلبات','dash.messages':'رسائل التواصل','dash.newUser':'إضافة مستخدم',
    'dash.password':'كلمة المرور','dash.userAdded':'تمت إضافة المستخدم.','dash.done':'تم.',
    'stat.students':'طلاب','stat.sponsors':'جهات داعمة','stat.investigators':'مستعلمون','stat.opportunities':'فرص دعم','stat.requests':'طلبات','stat.pending':'قيد المراجعة','stat.visited':'تمت زيارتها','stat.approved':'تمت الموافقة','stat.messages':'رسائل',
    'brand.name':'سَنَد','adm.title':'لوحة تحكم الإدارة','adm.tab.overview':'نظرة عامة','adm.tab.requests':'الطلبات','adm.tab.opportunities':'فرص الدعم','adm.tab.users':'المستخدمون','adm.tab.exchange':'عروض التبادل','adm.tab.messages':'الرسائل','adm.edit':'تعديل','adm.cancel':'إلغاء','adm.update':'حفظ التعديل','adm.editOpp':'تعديل فرصة دعم','adm.resetPw':'كلمة مرور جديدة','adm.newPw':'اكتب كلمة المرور الجديدة (٨ أحرف على الأقل):','adm.confirmDel':'متأكد من الحذف؟ مش هينفع تتراجع.','adm.markRead':'تمت القراءة','adm.unread':'جديدة','adm.owner':'صاحب العرض','adm.saved':'تم الحفظ.','adm.deleted':'تم الحذف.','adm.reasonTitle':'سبب الرفض','adm.reasonHint':'السبب بيوصل للطالب في إشعاره وعلى طلبه.','adm.reasonLabel':'السبب','adm.reasonSend':'تأكيد الرفض','adm.reasonRequired':'اكتب سبب الرفض (٥ أحرف على الأقل).','err.in_use':'المستخدم ده له عمليات تحقق مسجلة، مينفعش يتحذف.','err.self_demote':'مينفعش تغيّر دور حسابك إنت.','err.self_delete':'مينفعش تحذف حسابك.','stat.unread':'رسائل جديدة','stat.offers':'عروض تبادل',
  },
  en: {
    'nav.home':'Home','nav.about':'About','nav.opps':'Support','nav.exchange':'Book Exchange','nav.contact':'Contact',
    'nav.login':'Log in','nav.register':'Create account','nav.lang':'العربية','nav.dashboard':'My dashboard','nav.logout':'Log out',
    'nav.install':'Get the Sanaad app',
    'nav.installHint':'To install: open the browser menu (⋮), then "Install app" (or "Add to Home screen").',
    'nav.installWait':'Preparing install…',
    'brand.tagline':'Student social care platform','footer.about':'About','footer.contact':'Contact','footer.demo':'Demo role dashboards',
    'footer.project':'Sanad · Graduation project','footer.privacy':'Student data privacy',
    'common.all':'All','common.allTypes':'All types','common.allGovs':'All governorates','common.reset':'Reset filters','common.count':'Results:',
    'common.name':'Name','common.email':'Email','common.message':'Your message','common.send':'Send message','common.sent':'We got your message and will reply soon.',
    'common.empty':'No results right now.','common.gov':'Governorate','common.type':'Type','common.status':'Status','common.date':'Date','common.notes':'Notes',
    'common.delete':'Delete','common.save':'Save','common.sponsor':'Sponsor',
    'role.student':'Student','role.sponsor':'Supporter','role.investigator':'Field Investigator','role.admin':'Admin',
    'type.scholarship':'Scholarship','type.expenses':'Tuition & fees','type.books':'Books & supplies','ex.book':'Book','ex.tool':'Supplies',
    'status.pending':'Pending review','status.verified':'Verified','status.rejected':'Verification failed','status.approved':'Approved','status.declined':'Declined','status.visited':'Field visit recorded',
    'err.login_required':'Please log in first.','err.invalid_credentials':'Incorrect email or password.','err.role_mismatch':'Account type does not match this email.',
    'err.email_taken':'This email is already registered.','err.invalid_input':'Please check the data you entered.','err.weak_password':'Password must be at least 8 characters.',
    'err.forbidden':'You are not allowed to do this.','err.duplicate':'You already applied to this opportunity.','err.not_found':'Item not found.','err.server':'Something went wrong. Try again.',

    'login.title':'Log in','login.note':'Sign in to follow your requests.','login.password':'Password','login.hint':'At least 8 characters.',
    'login.role':'Account type','login.submit':'Log in','login.first':'New to Sanad?','login.welcome':'Welcome to Sanad.',
    'login.welcomeText':'Follow a support request, or open the dashboard for your role.','demo.title':'Explore role dashboards','demo.text':'Open any dashboard with a demo account.',
    'reg.title':'Create account','reg.fullname':'Full name','reg.password':'New password','reg.submit':'Create account','reg.have':'Already have an account?',
    'reg.welcome':'Start your journey with Sanad.','reg.welcomeText':'Apply for support, or join as a supporting entity.',

    'opps.eyebrow':'Support','opps.title':'Find the support that fits you.','opps.lead':'Explore examples of scholarships and support for fees and study supplies. You can filter by support type and governorate.',
    'opps.filter':'Filter opportunities','opps.type':'Support type','opps.apply':'Request this support','opps.applied':'Your request was sent. Track it from your dashboard.',
    'opps.needStudent':'Log in with a student account to apply.','opps.noteAsk':'Tell us why you need this support (optional):',
    'ex.eyebrow':'Books & supplies exchange','ex.title':'A used book, a new chance.','ex.lead':'List your books and study supplies, or look for supplies offered by students and supporters.',
    'ex.boxTitle':'Got spare study supplies?','ex.boxText':'Add your offer so it appears in the exchange list.','ex.add':'Add an offer','ex.filter':'Filter supplies','ex.type':'Supply type',
    'ex.itemName':'Book or item name','ex.desc':'Offer description','ex.submit':'Add offer','ex.added':'Your offer was added.','ex.needLogin':'Log in to add an offer.','ex.by':'By',
    'contact.eyebrow':'Contact us','contact.title':'How can we help?','contact.lead':'Write your inquiry about support, partnership, or using the platform.','contact.form':'Message us',
    'contact.subject':'Subject','contact.pick':'Choose a subject','contact.s1':'Question about support','contact.s2':'Partner as a supporting entity','contact.s3':'Problem with the platform','contact.s4':'Other',
    'contact.yourName':'Your name','contact.write':'Write your message here','contact.faq':'FAQ',
    'faq.q1':'How do I track my support request?','faq.a1':'Open your student dashboard. Each request shows its status: pending review, verified or approved.',
    'faq.q2':'How do I take part as a supporter?','faq.a2':'Create an account with the "Supporting entity" type, then add opportunities from your dashboard and review verified requests.',
    'faq.q3':'Can I offer a book as a donation?','faq.a3':'Of course. Go to the book exchange page and press "Add an offer".',

    'home.eyebrow':'Student social welfare platform','home.h1a':'Keep','home.h1b':'learning','home.h1c':'with Sanad',
    'home.lead':'We connect students with the right support, from scholarships and fees to books and study supplies, and help you track your request step by step.',
    'home.ctaAsk':'Request support','home.ctaGive':'Offer support','home.cardTitle':'Support request tracking','home.cardSub':'Example request status','home.cardBadge':'Verified',
    'home.forStudents':'For students','home.forStudentsText':'Discover available support','home.forSponsors':'For supporters','home.forSponsorsText':'Share an opportunity or in-kind help',
    'home.howEyebrow':'How does Sanad work?','home.howTitle':'From request to delivery.','home.howLead':'Follow your request and see which stage it has reached from your account.','home.howBtn':'Learn about the platform',
    'home.s1':'Submit your request','home.s1t':'Choose the support you need and enter your request details.','home.s2':'Follow verification','home.s2t':'A certified coordinator in your area reviews your request and contacts you if needed.',
    'home.s3':'Discover available support','home.s3t':'After verification, the platform team tracks which opportunities fit your case.',
    'home.pathsEyebrow':'Support paths','home.pathsTitle':'Support that helps you stay on track.','home.pathsLead':'From study costs to your everyday needs at university.',
    'home.p1':'Scholarship','home.p2':'Tuition & fees','home.p3':'Books & supplies','home.contactBtn':'Contact page','home.contactLead':'Talk to us if you have a question about a support request or an idea to collaborate with Sanad.',
    'about.eyebrow':'About Sanad','about.title':'Education opportunities closer to every student.','about.lead':'Sanad is a social care project that connects students with supporting organizations and local coordinators, and makes applying and tracking requests easier.',
    'about.whoEyebrow':'Platform roles','about.who':'Who takes part?',
    'about.w1':'Students','about.w1t':'Students apply for scholarships, fees, or supplies, and follow the progress of their request from the dashboard.',
    'about.w2':'Supporters','about.w2t':'Charities, institutions, and individuals add support opportunities and in-kind contributions.',
    'about.w3':'Field Investigator','about.w3t':'They visit students in the field and record the visit date, notes and any document; the admin makes the decision.',
    'about.w4':'Platform Admin','about.w4t':'Oversees approvals, requests, and reports to direct support where it is needed.',
    'about.privEyebrow':'Privacy','about.privTitle':'Student data is a trust.','about.priv1':'In the server-connected system, request data is shown only to those authorized to verify and provide support, based on their permissions. Aggregated statistics are used to understand needs and direct opportunities.',
    'about.ask':'Ask about the project',

    'dash.hello':'Hello,','dash.student':'Student dashboard','dash.sponsor':'Supporting entity dashboard','dash.investigator':'Field investigator dashboard','dash.admin':'Administration dashboard',
    'dash.myRequests':'My requests','dash.noRequests':'You have not applied for any support yet.','dash.browse':'Browse support opportunities',
    'dash.toVerify':'Verification requests','dash.studentCol':'Student','dash.verify':'Mark verified','dash.reject':'Reject','dash.verifyNotes':'Field verification notes',
    'opp.pending':'Waiting for admin approval','opp.approved':'Approved','opp.rejected':'Rejected','dash.oppStatus':'Status','dash.oppPendingNote':'The opportunity is hidden from students until the admin approves it.','adm.approveOpp':'Approve','adm.rejectOpp':'Reject','stat.pendingOpps':'Opportunities awaiting approval',
    'dash.visitCol':'Field visit','dash.visitForm':'Record a field visit','dash.pickRequest':'Request','dash.visitDate':'Visit date','dash.visitNotes':'Visit notes',
    'dash.visitDoc':'Visit document (optional)','dash.saveVisit':'Save visit','dash.visitSaved':'Visit recorded and the admin was notified.','dash.myVisits':'Visits you recorded',
    'dash.notes':'Notes','dash.openDoc':'Open document','dash.awaitVisit':'No visit recorded yet','dash.noPending':'No requests need a visit right now.',
    'dash.toDecide':'Requests ready for your decision','dash.approve':'Approve','dash.decline':'Decline','dash.myOpps':'Opportunities you added','dash.newOpp':'Add a support opportunity',
    'dash.titleAr':'Title (Arabic)','dash.titleEn':'Title (English)','dash.descAr':'Description (Arabic)','dash.descEn':'Description (English)','dash.addOpp':'Add opportunity','dash.oppAdded':'Opportunity added.',
    'apply.title':'Request support','apply.fullName':'Full name','apply.dob':'Date of birth','apply.reason':'Why you need support',
    'apply.docs':'Proof documents','apply.docsHint':'Upload a photo or PDF that shows your situation: up to 5 files, 5 MB each.','apply.send':'Send request',
    'err.invalid_name':'Enter your full name.','err.invalid_birth_date':'That date of birth is not valid.','err.invalid_reason':'Explain why you need support (at least 10 characters).',
    'err.reason_required':'A rejection reason is required.','err.invalid_visit_date':'That visit date is not valid.','err.invalid_visit_notes':'Add visit notes (at least 10 characters).',
    'err.documents_required':'Attach at least one proof document.','err.too_many_documents':'5 documents is the maximum.','err.invalid_document':'Unsupported document type (PDF or image only).',
    'err.document_too_large':'That document is larger than 5 MB.','err.upload_failed':'The document upload failed. Try again.',
    'notif.title':'Your notifications','notif.approved':'Your request was approved:','notif.declined':'Your request was declined:','notif.rejected':'Your request did not pass verification:',
    'notif.markRead':'Mark all as read','notif.empty':'No new notifications.','notif.unread':'new','notif.reason':'Reason:',
    'dash.fullName':'Full name','dash.dob':'Date of birth','dash.reason':'Reason','dash.docs':'Documents','dash.noDocs':'None',
    'common.cancel':'Cancel',
    'dash.stats':'Overview','dash.users':'Users','dash.requests':'All requests','dash.messages':'Contact messages','dash.newUser':'Add a user',
    'dash.password':'Password','dash.userAdded':'User added.','dash.done':'Done.',
    'stat.students':'Students','stat.sponsors':'Sponsors','stat.investigators':'Investigators','stat.opportunities':'Opportunities','stat.requests':'Requests','stat.pending':'Pending','stat.visited':'Visited','stat.approved':'Approved','stat.messages':'Messages',
    'brand.name':'Sanad','adm.title':'Admin control panel','adm.tab.overview':'Overview','adm.tab.requests':'Requests','adm.tab.opportunities':'Opportunities','adm.tab.users':'Users','adm.tab.exchange':'Exchange offers','adm.tab.messages':'Messages','adm.edit':'Edit','adm.cancel':'Cancel','adm.update':'Save changes','adm.editOpp':'Edit support opportunity','adm.resetPw':'Reset password','adm.newPw':'Enter the new password (at least 8 characters):','adm.confirmDel':'Delete this item? This cannot be undone.','adm.markRead':'Mark as read','adm.unread':'New','adm.owner':'Owner','adm.saved':'Saved.','adm.deleted':'Deleted.','adm.reasonTitle':'Rejection reason','adm.reasonHint':'The student sees this reason in their notification and on the request.','adm.reasonLabel':'Reason','adm.reasonSend':'Confirm rejection','adm.reasonRequired':'Write the rejection reason (at least 5 characters).','err.in_use':'This user has recorded verifications and cannot be deleted.','err.self_demote':'You cannot change your own role.','err.self_delete':'You cannot delete your own account.','stat.unread':'New messages','stat.offers':'Exchange offers',
  },
};

// ---------- المحرك ----------
let LANG = localStorage.getItem('lang') || 'ar';
function t(key) {
  // مفتاح ناقص مايوصلش للمستخدم كنص خام
  const dict = DICT[LANG] || {};
  if (dict[key]) return dict[key];
  if (DICT.en && DICT.en[key]) return DICT.en[key];
  if (String(key).indexOf('err.') === 0) return LANG === 'ar' ? 'حصل خطأ، جرّب تاني.' : 'Something went wrong, try again.';
  const tail = String(key).split('.').pop().replace(/_/g, ' ');
  return tail.charAt(0).toUpperCase() + tail.slice(1);
}
function govName(key) { const g = GOVS.find((x) => x[0] === key); return g ? g[LANG === 'ar' ? 1 : 2] : key; }
function pick(obj, field) { return obj[field + '_' + LANG] || obj[field + '_ar'] || ''; }
function fmtDate(s) { return s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString(LANG === 'ar' ? 'ar-EG' : 'en-GB') : ''; }

function applyLang() {
  const html = document.documentElement;
  html.lang = LANG; html.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('img[data-src-ar]').forEach((im) => { im.src = LANG === 'ar' ? im.dataset.srcAr : im.dataset.srcEn; });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('select[data-govs]').forEach((sel) => {
    const keep = sel.value, first = sel.dataset.govs; // "all" = أول خيار "كل المحافظات"
    sel.innerHTML = (first === 'all' ? `<option value="">${t('common.allGovs')}</option>` : '') +
      GOVS.map((g) => `<option value="${g[0]}">${g[LANG === 'ar' ? 1 : 2]}</option>`).join('');
    sel.value = keep;
  });
  document.title = (t('brand.name') !== 'brand.name' ? t('brand.name') : 'سَنَد') + ' | ' + (document.body.dataset.title ? t(document.body.dataset.title) : '');
}
function setLang(l) { LANG = l; localStorage.setItem('lang', l); applyLang(); document.dispatchEvent(new Event('langchange')); }
// ضبط اتجاه الصفحة بدري عشان ما يحصلش وميض
document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
