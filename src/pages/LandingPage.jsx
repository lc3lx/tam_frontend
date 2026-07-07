import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  MessageCircle,
  Bot,
  BarChart3,
  Users,
  ShieldCheck,
  Zap,
  ArrowLeft,
  CheckCircle2,
  Menu,
  X,
  Smartphone,
  Globe,
  Briefcase,
  Megaphone,
} from "lucide-react";

// WhatsApp Icon SVG Component
const WhatsAppIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

const InstagramIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const FacebookIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const CustomStyle = `
  <style>
    :root {
      --primary-green: #10b981; /* Tailwind emerald-500 */
      --primary-green-hover: #059669; /* Tailwind emerald-600 */
      --primary-blue: #3b82f6; /* Tailwind blue-500 */
      --primary-blue-hover: #2563eb; /* Tailwind blue-600 */
      --bg-light: #ffffff;
      --bg-lighter: #f8fafc; /* Tailwind slate-50 */
      --card-bg: #ffffff;
      --text-dark: #0f172a;
      --text-muted: #475569;
    }
    
    body {
      background-color: var(--bg-lighter);
      color: var(--text-dark);
    }

    .brand-gradient-text {
      background: linear-gradient(to right, var(--primary-blue), var(--primary-green));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .btn-primary {
      background: linear-gradient(to right, var(--primary-green), var(--primary-blue));
      color: #ffffff;
      font-weight: 700;
      transition: all 0.3s ease;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);
    }
    
    .btn-primary:hover {
      box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
      transform: translateY(-2px);
      filter: brightness(1.1);
    }

    .btn-outline-primary {
      border: 2px solid var(--primary-blue);
      color: var(--primary-blue);
      font-weight: 600;
      transition: all 0.3s ease;
      background-color: transparent;
    }

    .btn-outline-primary:hover {
      background-color: rgba(59, 130, 246, 0.1);
    }

    .feature-card {
      background: var(--card-bg);
      border: 1px solid #e2e8f0;
      transition: all 0.3s ease;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
    }
    
    .feature-card:hover {
      border-color: rgba(16, 185, 129, 0.3);
      transform: translateY(-5px);
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
    }

    .nav-link {
      color: var(--text-muted);
      transition: color 0.2s;
    }
    .nav-link:hover {
      color: var(--primary-blue);
    }

    /* Ambient background glows for light theme */
    .glow-1 {
      position: absolute;
      top: -10%;
      right: -5%;
      width: 50vw;
      height: 50vw;
      background: radial-gradient(circle, rgba(16, 185, 129, 0.08) 0%, rgba(255, 255, 255, 0) 70%);
      z-index: 0;
      pointer-events: none;
    }
    .glow-2 {
      position: absolute;
      bottom: 10%;
      left: -10%;
      width: 60vw;
      height: 60vw;
      background: radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, rgba(255, 255, 255, 0) 70%);
      z-index: 0;
      pointer-events: none;
    }
  </style>
`;

const LandingPage = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const features = [
    {
      icon: MessageCircle,
      title: "صندوق وارد موحد",
      description: "إدارة رسائل واتساب، إنستغرام، وفيسبوك ماسنجر من شاشة واحدة لسرعة الرد والمتابعة.",
    },
    {
      icon: Bot,
      title: "رد آلي بالذكاء الاصطناعي",
      description: "روبوتات دردشة تعمل بتقنيات OpenAI تفهم سياق العميل وترد نيابة عنك بذكاء 24/7.",
    },
    {
      icon: Briefcase,
      title: "نظام CRM متكامل",
      description: "إدارة العملاء، التصنيفات، مسارات المبيعات (Pipeline) وإغلاق الصفقات بفعالية.",
    },
    {
      icon: Megaphone,
      title: "حملات تسويقية (Broadcast)",
      description: "إطلاق حملات مستهدفة عبر واتساب مع قوالب معتمدة ومتابعة دقيقة للأداء.",
    },
    {
      icon: Users,
      title: "إدارة فرق العمل",
      description: "توزيع المحادثات، تحديد صلاحيات الموظفين، وتقارير أداء لكل موظف.",
    },
    {
      icon: Zap,
      title: "أتمتة العمليات (Automation)",
      description: "إرسال فواتير، رسائل OTP، وتنبيهات تلقائية تربط بين متجرك وعملائك لحظياً.",
    },
  ];

  return (
    <div dir="rtl" className="font-arabic overflow-x-hidden relative min-h-screen">
      <div dangerouslySetInnerHTML={{ __html: CustomStyle }} />
      
      {/* Ambient Glows */}
      <div className="glow-1" />
      <div className="glow-2" />

      {/* ─── Navbar ───────────────────────────────────────────────────────── */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled ? "bg-white/90 backdrop-blur-md shadow-md py-3" : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center shadow-lg">
              <Globe className="text-white w-6 h-6" />
            </div>
            <span className="text-2xl font-black text-slate-900 tracking-wider">TAM</span>
          </div>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-8 font-medium">
            <a href="#features" className="nav-link">المميزات</a>
            <a href="#solutions" className="nav-link">الحلول</a>
            <a href="#pricing" className="nav-link">الأسعار</a>
            <a href="#contact" className="nav-link">تواصل معنا</a>
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-4">
            <Link to="/login" className="btn-outline-primary px-6 py-2.5 rounded-lg">
              تسجيل الدخول
            </Link>
            <Link to="/register" className="btn-primary px-6 py-2.5 rounded-lg">
              ابدأ مجاناً
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden text-slate-900"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-slate-200 p-4 flex flex-col gap-4 shadow-xl">
            <a href="#features" className="text-slate-700 font-medium p-2" onClick={() => setMobileMenuOpen(false)}>المميزات</a>
            <a href="#solutions" className="text-slate-700 font-medium p-2" onClick={() => setMobileMenuOpen(false)}>الحلول</a>
            <a href="#pricing" className="text-slate-700 font-medium p-2" onClick={() => setMobileMenuOpen(false)}>الأسعار</a>
            <div className="flex flex-col gap-3 pt-4 border-t border-slate-100">
              <Link to="/login" className="btn-outline-primary px-4 py-3 text-center rounded-lg">تسجيل الدخول</Link>
              <Link to="/register" className="btn-primary px-4 py-3 text-center rounded-lg">ابدأ مجاناً</Link>
            </div>
          </div>
        )}
      </nav>

      {/* ─── Hero Section ─────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 px-4 z-10 overflow-hidden">
        {/* Background Decorative blob */}
        <div className="absolute top-0 right-0 -z-10 translate-x-1/3 -translate-y-1/4">
          <svg width="600" height="600" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <path fill="#10b981" fillOpacity="0.05" d="M44.7,-76.4C58.8,-69.2,71.8,-59.1,80.7,-46C89.6,-32.9,94.4,-16.4,93.6,-0.5C92.8,15.5,86.4,31,76.5,43.5C66.6,56,53.2,65.5,38.8,72.3C24.4,79.1,9,83.2,-5.3,81.1C-19.6,79,-32.8,70.7,-45.5,61.4C-58.2,52,-70.4,41.5,-77.9,28.2C-85.4,14.9,-88.2,-1.2,-84.8,-16C-81.4,-30.8,-71.8,-44.3,-59.7,-52.8C-47.6,-61.3,-33,-64.8,-19.1,-67.2C-5.2,-69.6,8.1,-70.9,21.5,-72.5C34.9,-74.1,48.4,-76,44.7,-76.4Z" transform="translate(100 100)" />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12">
          {/* Text Content */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="flex-1 text-center lg:text-right"
          >.
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-sm text-blue-700 font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              النظام الأكثر تقدماً وأماناً للأعمال
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight mb-6">
              حوّل <span className="brand-gradient-text">رسائل العملاء</span> إلى مبيعات مضاعفة
            </h1>
            
            <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              منصة ذكية تجمع محادثات واتساب، إنستغرام، وفيسبوك في مكان واحد. 
              تساعد فريقك على الرد أسرع، أتمتة العمليات بالذكاء الاصطناعي، 
              وإغلاق الصفقات بكفاءة أعلى عبر نظام CRM متكامل.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
              <Link to="/register" className="btn-primary w-full sm:w-auto px-8 py-4 rounded-xl text-lg flex items-center justify-center gap-2">
                <span>ابدأ تجربتك مجاناً</span>
                <ArrowLeft size={20} />
              </Link>
              <a href="#features" className="w-full sm:w-auto px-8 py-4 rounded-xl text-lg text-slate-700 hover:bg-slate-100 transition flex items-center justify-center font-medium">
                استكشف المميزات
              </a>
            </div>
            
            <div className="mt-8 flex items-center justify-center lg:justify-start gap-6 text-slate-500 text-sm">
              <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-green-500" /> بدون بطاقة ائتمان</div>
              <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-green-500" /> إعداد في 5 دقائق</div>
            </div>
          </motion.div>

          {/* Visual Mockup */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="flex-1 w-full max-w-2xl relative"
          >
            {/* Floating elements */}
            <motion.div 
              animate={{ y: [-10, 10, -10] }} 
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute -top-6 -right-6 bg-white p-4 rounded-2xl border border-slate-100 shadow-xl z-20 flex items-center gap-3"
            >
              <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center">
                <WhatsAppIcon className="w-6 h-6 text-green-500" />
              </div>
              <div>
                <p className="text-slate-800 text-sm font-bold">رسالة جديدة</p>
                <p className="text-slate-500 text-xs">هل يتوفر المنتج باللون الأسود؟</p>
              </div>
            </motion.div>

            <motion.div 
              animate={{ y: [10, -10, 10] }} 
              transition={{ duration: 5, repeat: Infinity }}
              className="absolute -bottom-8 -left-6 bg-white p-4 rounded-2xl border border-slate-100 shadow-xl z-20 flex items-center gap-3"
            >
              <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                <Bot className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="text-slate-800 text-sm font-bold">رد تلقائي (AI)</p>
                <p className="text-slate-500 text-xs">نعم، متوفر ومشمول بخصم 10% اليوم.</p>
              </div>
            </motion.div>

            {/* Dashboard Image / Illustration */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-2xl bg-slate-50 aspect-[4/3] flex flex-col">
              <div className="h-8 bg-slate-100 border-b border-slate-200 flex items-center px-4 gap-2">
                <div className="w-3 h-3 rounded-full bg-red-400"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                <div className="w-3 h-3 rounded-full bg-green-400"></div>
              </div>
              <div className="flex-1 p-6 flex gap-4">
                {/* Sidebar mock */}
                <div className="w-16 sm:w-48 hidden sm:flex flex-col gap-3 border-l border-slate-200 pl-4">
                  <div className="h-4 w-24 bg-slate-300 rounded mb-4"></div>
                  <div className="h-8 w-full bg-slate-200 rounded"></div>
                  <div className="h-8 w-full bg-slate-200 rounded"></div>
                  <div className="h-8 w-full bg-slate-100 rounded"></div>
                </div>
                {/* Main content mock */}
                <div className="flex-1 flex flex-col gap-4">
                  {/* Header */}
                  <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-300"></div>
                      <div>
                        <div className="h-3 w-24 bg-slate-400 rounded mb-2"></div>
                        <div className="h-2 w-16 bg-slate-300 rounded"></div>
                      </div>
                    </div>
                    <div className="px-3 py-1 rounded bg-green-100 text-green-700 text-xs font-medium">مهتم جداً</div>
                  </div>
                  {/* Chat */}
                  <div className="flex-1 flex flex-col gap-3 justify-end">
                    <div className="self-end bg-green-50 p-3 rounded-2xl rounded-tr-none max-w-[80%] border border-green-100">
                      <div className="h-2 w-32 bg-green-200 rounded mb-2"></div>
                      <div className="h-2 w-20 bg-green-200 rounded"></div>
                    </div>
                    <div className="self-start bg-white p-3 rounded-2xl rounded-tl-none max-w-[80%] border border-slate-200 shadow-sm">
                      <div className="h-2 w-40 bg-slate-200 rounded mb-2"></div>
                      <div className="h-2 w-24 bg-slate-200 rounded"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── Supported Platforms ──────────────────────────────────────────── */}
      <section className="py-10 border-y border-slate-200 bg-white z-10 relative">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-slate-500 font-semibold mb-6">متوافق بالكامل مع المنصات المفضلة لعملائك</p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-70 grayscale hover:grayscale-0 transition-all duration-300">
            <div className="flex items-center gap-2 text-slate-800"><WhatsAppIcon className="w-8 h-8 text-green-500" /><span className="font-bold text-xl">WhatsApp API</span></div>
            <div className="flex items-center gap-2 text-slate-800"><InstagramIcon className="w-8 h-8 text-pink-500" /><span className="font-bold text-xl">Instagram</span></div>
            <div className="flex items-center gap-2 text-slate-800"><FacebookIcon className="w-8 h-8 text-blue-600" /><span className="font-bold text-xl">Messenger</span></div>
          </div>
        </div>
      </section>

      {/* ─── Features Section ─────────────────────────────────────────────── */}
      <section id="features" className="py-24 px-4 z-10 relative bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4">
              ميزات مصممة <span className="brand-gradient-text">للمبيعات والدعم</span>
            </h2>
            <p className="text-slate-600 text-lg max-w-2xl mx-auto">
              لا تكتفِ بتلقي الرسائل. امتلك الأدوات التي تحول كل محادثة إلى فرصة بيع حقيقية عبر منصة واحدة تدير كل شيء.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="feature-card p-8 rounded-2xl"
              >
                <div className="w-14 h-14 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-6 text-blue-600">
                  <feature.icon size={28} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── AI Section (Highlight) ───────────────────────────────────────── */}
      <section className="py-24 px-4 bg-white border-y border-slate-200 z-10 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-1/3 h-full bg-gradient-to-l from-green-500/5 to-transparent pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <motion.div 
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex-1"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-sm font-bold mb-6 border border-blue-100">
              <Bot size={16} /> المدعوم بالذكاء الاصطناعي
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6 leading-tight">
              دع الذكاء الاصطناعي <br/>يتحدث نيابةً عنك بذكاء
            </h2>
            <p className="text-slate-600 text-lg mb-8 leading-relaxed">
              لست بحاجة لتوظيف فريق ضخم للرد على الاستفسارات المتكررة. نظامنا المدعوم بنماذج OpenAI يفهم أسئلة عملائك، يقدم توصيات بالمنتجات، ويخصص رسائله بناءً على سياق المحادثة.
            </p>
            
            <ul className="space-y-4 mb-8">
              {[
                "الرد التلقائي على جميع المحادثات الواردة 24/7.",
                "فهم سياق المحادثة واللهجات المحلية بفضل OpenAI.",
                "إمكانية تحويل المحادثة إلى موظف بشري عند الحاجة.",
                "تدريب الذكاء الاصطناعي على بيانات شركتك وقائمة منتجاتك."
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <CheckCircle2 className="text-green-500 shrink-0 mt-1" size={20} />
                  <span className="text-slate-700">{item}</span>
                </li>
              ))}
            </ul>
            
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="flex-1 w-full"
          >
            <div className="relative rounded-2xl bg-white p-8 border border-slate-200 shadow-xl">
              <div className="flex flex-col gap-4">
                {/* Customer */}
                <div className="self-end bg-slate-100 text-slate-800 p-4 rounded-2xl rounded-tr-none max-w-[85%] text-sm shadow-sm border border-slate-200">
                  السلام عليكم، بخصوص عرض اليوم الوطني، هل يشمل المنتجات المخفضة؟ وبكم التوصيل للرياض؟
                </div>
                {/* AI Typing */}
                <div className="self-start flex items-center gap-2 mb-1">
                  <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                    <Bot size={14} className="text-blue-600" />
                  </div>
                  <span className="text-xs text-slate-500">TAM AI يرد الآن...</span>
                </div>
                {/* AI Reply */}
                <div className="self-start bg-blue-50 border border-blue-100 text-slate-800 p-4 rounded-2xl rounded-tl-none max-w-[85%] text-sm shadow-sm">
                  وعليكم السلام ورحمة الله وبركاته 🌙
                  <br/><br/>
                  نعم! عرض اليوم الوطني (خصم 20%) يشمل جميع المنتجات حتى المخفضة منها. 
                  بالنسبة للتوصيل لمدينة الرياض فهو <strong>مجاني</strong> للطلبات فوق 200 ريال.
                  <br/><br/>
                  هل أساعدك في إتمام الطلب؟
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── How to start ─────────────────────────────────────────────────── */}
      <section className="py-24 px-4 z-10 relative bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4">
              كيف تبدأ في <span className="brand-gradient-text">ثلاث خطوات</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "1", title: "سجل واربط حساباتك", desc: "أنشئ حسابك واربط واتساب وإنستغرام بضغطة زر واحدة عبر واجهة Meta المعتمدة." },
              { step: "2", title: "فعّل الذكاء الاصطناعي", desc: "أضف منتجاتك ومعلومات شركتك، ودع الذكاء الاصطناعي يقرأها ويتعلم كيفية الرد." },
              { step: "3", title: "أطلق الحملات وبِع أكثر", desc: "استخدم نظام CRM لمتابعة العملاء المهتمين، وأرسل حملات تسويقية لزيادة مبيعاتك." }
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="w-16 h-16 mx-auto bg-white border-2 border-green-500 rounded-full flex items-center justify-center text-2xl font-bold text-green-600 mb-6 shadow-lg shadow-green-500/20">
                  {item.step}
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-3">{item.title}</h3>
                <p className="text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Section ──────────────────────────────────────────────────── */}
      <section className="py-20 px-4 z-10 relative">
        <div className="max-w-5xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-3xl overflow-hidden"
          >
            {/* Background gradient for CTA */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-green-500 to-blue-500"></div>
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            
            <div className="relative p-12 md:p-16 text-center">
              <h2 className="text-3xl md:text-5xl font-black text-white mb-6 drop-shadow-md">
                جاهز لنقل تواصلك إلى مستوى مختلف؟
              </h2>
              <p className="text-xl text-white/90 mb-10 max-w-2xl mx-auto font-medium">
                ابدأ رحلتك مع TAM اليوم، وفعّل أدواتك التسويقية والتشغيلية ضمن نظام رسمي وموثوق يجمع كل قنواتك.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/register" className="bg-white text-green-600 hover:bg-slate-50 px-8 py-4 rounded-xl font-bold text-lg transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 w-full sm:w-auto text-center">
                  إنشاء حساب مجاني
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────────────────────── */}
      <footer className="bg-white pt-16 pb-8 px-4 border-t border-slate-200 z-10 relative">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-10 mb-12">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center shadow-sm">
                <Globe className="text-white w-5 h-5" />
              </div>
              <span className="text-2xl font-black text-slate-900 tracking-wider">TAM</span>
            </div>
            <p className="text-slate-600 max-w-md leading-relaxed mb-6">
              TAM هي منصة ذكية لإدارة محادثات الأعمال عبر WhatsApp و Instagram و Messenger. 
              توفر صندوق وارد موحد، أتمتة بالذكاء الاصطناعي، وحملات تسويقية لتسهيل نمو أعمالك.
            </p>
          </div>
          
          <div>
            <h4 className="text-slate-900 font-bold mb-4">روابط سريعة</h4>
            <ul className="space-y-2">
              <li><a href="#features" className="text-slate-500 hover:text-blue-600 transition">المميزات</a></li>
              <li><a href="#solutions" className="text-slate-500 hover:text-blue-600 transition">الحلول</a></li>
              <li><a href="#pricing" className="text-slate-500 hover:text-blue-600 transition">الأسعار</a></li>
              <li><Link to="/login" className="text-slate-500 hover:text-blue-600 transition">تسجيل الدخول</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-slate-900 font-bold mb-4">تواصل معنا</h4>
            <ul className="space-y-2 text-slate-500">
              <li>support@tam-crm.com</li>
              <li>المملكة العربية السعودية</li>
            </ul>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto pt-8 border-t border-slate-200 text-center text-slate-500 text-sm">
          <p>© {new Date().getFullYear()} TAM Platform. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
