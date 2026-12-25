// بيانات التطبيق الثابتة. الأسعار والأصناف الفعلية في قاعدة البيانات. PRODUCTS هنا بيتستخدم لمعرفة مين ليه صورة.
const HOTLINE = '16562';

// order: 'branch' معناها القسم ده بيتحجز من الفرع بس، ومايدخلش السلة
const CATS = [
  { id: 'cake', name: 'تورت', img: 'mix', order: 'branch' },
  { id: 'gateau', name: 'جاتوه', img: 'milky' },
  { id: 'eastern', name: 'شرقي', img: 'baklava' },
  { id: 'biscuit', name: 'بسكويت', img: 'biscuit' },
  { id: 'choc', name: 'شيكولاتة', img: 'choc' },
  { id: 'bakery', name: 'مخبوزات', img: 'cinnabon' },
  { id: 'cafe', name: 'خالد كافيه', img: 'cappuccino' }
];

const PRODUCTS = [
  { id: 'mix', cat: 'cake', name: 'تورتة الميكس', unit: 'تورتة كاملة', price: 350, best: true },
  { id: 'strawberry', cat: 'cake', name: 'تورتة شيكولاتة بالفراولة', unit: 'تورتة كاملة', price: 380, best: true },
  { id: 'bundt', cat: 'cake', name: 'كيكة شيكولاتة', unit: 'قطعة كاملة', price: 180 },
  { id: 'milky', cat: 'gateau', name: 'جاتوه ميلكي', unit: 'بالقطعة', price: 30, best: true },
  { id: 'labany', cat: 'gateau', name: 'جاتوه لباني', unit: 'بالقطعة', price: 30 },
  { id: 'minibox', cat: 'gateau', name: 'علبة ميني جاتوه', unit: 'علبة', price: 220 },
  { id: 'baklava', cat: 'eastern', name: 'صينية شرقي مشكل', unit: 'بالكيلو', price: 200, best: true },
  { id: 'biscuit', cat: 'biscuit', name: 'بسكويت وبيتي فور', unit: 'بالعلبة', price: 150 },
  { id: 'choc', cat: 'choc', name: 'صينية شيكولاتة المناسبات', unit: 'بالصينية', price: 400 },
  { id: 'cinnabon', cat: 'bakery', name: 'سينابون', unit: 'بالقطعة', price: 35 },
  { id: 'croissant', cat: 'bakery', name: 'كرواسون شيكولاتة', unit: 'بالقطعة', price: 25 },
  { id: 'sticks', cat: 'bakery', name: 'عيش سن', unit: 'بالكيس', price: 40 },
  { id: 'pizza', cat: 'bakery', name: 'فطيرة بيتزا', unit: 'بالقطعة', price: 90 },
  { id: 'cappuccino', cat: 'cafe', name: 'كابتشينو', unit: 'كوباية', price: 45, badge: 'جديد' }
];

// صور تجريبية مؤقتة لمعاينة قسم الشرقي. أي صورة تترفع من صفحة الإدارة بتغطي عليها.
const TRIAL_PHOTOS = ['m050', 'm052', 'm053', 'm068', 'm071', 'm072', 'm073', 'm074', 'm075', 'm076', 'm077', 'm080', 'm082', 'm083', 'm084', 'm087', 'm088', 'm090', 'm091', 'm092', 'm099', 'm105', 'm107'];

// المواقع من آرتيفاكت «خريطة الفروع». الفرع اللي موقعه تقريبي أو محتاج تأكيد مالوش إحداثيات هنا، عشان العميل مايروحش مكان غلط.
const BRANCHES = [
  { id: 'km21', name: 'ك 21', at: [31.07886, 29.73592], hint: 'بجانب زورو كافيه', cafe: true },
  { id: 'bitash', name: 'البيطاش', at: [31.11683, 29.79642] },
  { id: 'hanoville', name: 'الهانوفيل', at: [31.09973, 29.77064] },
  { id: 'solb', name: 'الحديد والصلب', at: [31.09346, 29.76055] },
  { id: 'sahel', name: 'الساحل' },
  { id: 'mix-b', name: 'خالد ميكس', at: [31.07962, 29.84282] },
  { id: 'abdelqader', name: 'عبد القادر' },
  { id: 'wardian', name: 'الورديان', at: [31.16516, 29.86597] },
  { id: 'ragheb', name: 'راغب' },
  { id: 'attarin', name: 'العطارين' },
  { id: 'moharam', name: 'محرم بك', at: [31.19178, 29.90789] },
  { id: 'smouha', name: 'سموحة', at: [31.2074, 29.93679] },
  { id: 'matar', name: 'المطار', at: [31.19321, 29.94343] },
  { id: 'abis', name: 'أبيس', at: [31.18178, 29.99491] },
  { id: 'awayed', name: 'العوايد', at: [31.22227, 29.99719] },
  { id: 'watania', name: 'الوطنية', at: [31.2223, 29.97054] },
  { id: 'eisawy', name: 'العيسوي', at: [31.25848, 29.98324] },
  { id: 'b45', name: 'فرع 45' },
  { id: 'mostafa', name: 'مصطفى كامل', at: [31.26004, 30.01159] },
  { id: 'mandara', name: 'المندرة', at: [31.27841, 30.01637] },
  { id: 'nahda', name: 'النهضة', at: [30.98019, 29.92969] },
  { id: 'gomhoria', name: 'عامرية جمهورية', at: [31.01758, 29.79694] },
  { id: 'kesm', name: 'عامرية قسم', at: [31.00956, 29.80528] },
  { id: 'borg', name: 'برج العرب', at: [30.89006, 29.58467] }
];

// من كارت «تنويه هام» بتاع الشركة: دي القنوات الوحيدة المعتمدة
const CHANNELS = [
  { id: 'hotline', name: 'الخط الساخن', value: HOTLINE, href: 'tel:' + HOTLINE, icon: 'phone', note: 'للطلبات والاستفسارات والشكاوى' },
  { id: 'facebook', name: 'صفحتنا الرسمية الوحيدة على فيسبوك', value: 'facebook.com/khaledomarpatsry', href: 'https://www.facebook.com/khaledomarpatsry', icon: 'page', note: 'أي صفحة تانية باسمنا مش بتاعتنا' }
];

const STATUS = {
  new: 'في انتظار التأكيد', confirmed: 'وصل الفرع', preparing: 'بيتحضر', ready: 'جاهز',
  out: 'في الطريق', done: 'اتسلّم', cancelled: 'اتلغى'
};
const FLOW = {
  delivery: ['new', 'confirmed', 'preparing', 'ready', 'out', 'done'],
  pickup: ['confirmed', 'preparing', 'ready', 'done']
};
const CANCEL_REASONS = ['العميل مابيردش', 'العميل لغى', 'خارج نطاق التوصيل', 'الصنف مش متاح', 'رقم غلط'];
