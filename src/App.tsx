import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import type { Lang, SalonSettings } from './lib/supabase'
import AppShell from './components/AppShell'
import DashboardPage from './pages/DashboardPage'
import CustomersPage from './pages/CustomersPage'
import AutomationsPage from './pages/AutomationsPage'
import InvoicesPage from './pages/InvoicesPage'
import StaffPage from './pages/StaffPage'
import ServicesPage from './pages/ServicesPage'
import SettingsPage from './pages/SettingsPage'
import CalendarPage from './pages/CalendarPage'
import POSPage from './pages/POSPage'
import InventoryPage from './pages/InventoryPage'
import ReportsPage from './pages/ReportsPage'
import { AppointmentsPage } from './pages/AppointmentsPage'
import { CreateInvoicePage } from './pages/CreateInvoicePage'
import Icon from './components/Icon'
import type { Session } from '@supabase/supabase-js'

// ─── Types ──────────────────────────────────────────────────────────────────
type Lang2 = Lang

// ─── Login translations ───────────────────────────────────────────────────────
const T = {
  ar: {
    dir: 'rtl' as const, tagline: 'منصة إدارة الصالونات',
    heading: 'إدارة صالونك\nبذكاء وأناقة',
    sub: 'المنصة السحابية الأولى للصالونات في المملكة العربية السعودية والخليج',
    s1l: 'زيادة في الإيرادات', s1v: '+38%', s1s: 'مقارنةً بالشهر الماضي',
    s2l: 'حجز ناجح اليوم', s2v: '142', s2s: 'حجزاً مكتملاً',
    s3l: 'تذكيرات واتساب', s3v: '98%', s3s: 'نسبة التسليم الناجح',
    welcome: 'مرحباً بعودتك', wSub: 'تسجيل الدخول إلى لوحة تحكم صالونك',
    emailL: 'البريد الإلكتروني', emailP: 'salon@example.com',
    passL: 'كلمة المرور', passP: '••••••••',
    forgot: 'نسيت كلمة المرور؟', signIn: 'تسجيل الدخول', signing: 'جارٍ الدخول...',
    noAcc: 'ليس لديك حساب؟', create: 'إنشاء حساب صالون جديد',
    emailErr: 'البريد الإلكتروني غير صحيح', passErr: 'كلمة المرور مطلوبة',
    authErr: 'بيانات الدخول غير صحيحة. يرجى المحاولة مرة أخرى.',
    sysOk: 'النظام يعمل بكامل طاقته', compliance: 'نظام سحابي مخصص للسوق السعودي والخليج',
    features: 'استكشف المميزات',
  },
  en: {
    dir: 'ltr' as const, tagline: 'Salon Management Platform',
    heading: 'Manage Your Salon\nSmarter & Elegant',
    sub: 'The #1 cloud platform for beauty salons in Saudi Arabia & the Gulf region',
    s1l: 'Revenue Growth', s1v: '+38%', s1s: 'vs last month',
    s2l: 'Bookings Today', s2v: '142', s2s: 'completed',
    s3l: 'WhatsApp Alerts', s3v: '98%', s3s: 'delivery rate',
    welcome: 'Welcome Back', wSub: 'Sign in to your salon dashboard',
    emailL: 'Email address', emailP: 'salon@example.com',
    passL: 'Password', passP: '••••••••',
    forgot: 'Forgot password?', signIn: 'Sign In', signing: 'Signing in...',
    noAcc: "Don't have an account?", create: 'Create a salon account',
    emailErr: 'Enter a valid email', passErr: 'Password is required',
    authErr: 'Incorrect credentials. Please try again.',
    sysOk: 'All systems operational', compliance: 'Tailored for Saudi & Gulf Markets',
    features: 'Explore Features',
  },
}

const SALON_IMG = 'https://images.unsplash.com/photo-1706629503650-cade709d15e3?w=1200&h=900&fit=crop&auto=format'

function SalonixMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <rect width="40" height="40" rx="10" fill="#E11D6A" />
      <path d="M20 8C20 8 12 13 12 20C12 24.4183 15.5817 28 20 28C24.4183 28 28 24.4183 28 20C28 13 20 8 20 8Z" fill="white" opacity="0.9" />
      <circle cx="20" cy="32" r="2" fill="white" opacity="0.7" />
    </svg>
  )
}

// ─── Features Modal ───────────────────────────────────────────────────────────
const FEATURES = [
  { icon: 'pos', ar: 'نقطة البيع الذكية', en: 'Smart Point of Sale', ar2: 'كاشير متكامل مع دعم بطاقة، كاش، وتحويل', en2: 'Full cashier with card, cash & bank transfer' },
  { icon: 'invoice', ar: 'فواتير قابلة للطباعة', en: 'Printable Invoices', ar2: 'طباعة فواتير حرارية احترافية بنقرة واحدة', en2: 'Print professional thermal receipts in one click' },
  { icon: 'whatsapp', ar: 'أتمتة الواتساب', en: 'WhatsApp Automation', ar2: 'تذكيرات مواعيد وإرسال تقرير يومي لصاحب الصالون', en2: 'Appointment reminders & daily reports to owner' },
  { icon: 'inventory', ar: 'إدارة المخزون', en: 'Inventory Management', ar2: 'تتبع المنتجات وتنبيهات المخزون المنخفض التلقائية', en2: 'Track products with automatic low-stock alerts' },
  { icon: 'performance', ar: 'تتبع أداء الموظفين', en: 'Staff Performance', ar2: 'ترتيب الأداء، العمولات، وتحليل المبيعات لكل موظف', en2: 'Performance ranking, commissions & sales analytics' },
  { icon: 'reports', ar: 'تقارير وتحليلات', en: 'Reports & Analytics', ar2: 'تحليل يومي وأسبوعي وشهري للإيرادات وطرق الدفع', en2: 'Daily, weekly & monthly revenue analysis' },
  { icon: 'customers', ar: 'ملف العميل 360', en: 'Customer 360', ar2: 'سجل كامل للزيارات والمبيعات والتفضيلات لكل عميل', en2: 'Complete client history of visits, spending & preferences' },
  { icon: 'smartphone', ar: 'تطبيق PWA', en: 'PWA App', ar2: 'ينزّل على أي جهاز كأداة مستقلة بدون متجر تطبيقات', en2: 'Install on any device as a standalone app, no app store needed' },
  { icon: 'shield', ar: 'دعم العملة المحلية', en: 'Local Currency & SAR Support', ar2: 'السجل التجاري، العملة بالريال (ر.س)، والفوترة (قيد التطوير)', en2: 'CR number, SAR currency, E-invoicing under development' },
  { icon: 'sparkle', ar: 'منصة حديثة', en: 'Modern Platform', ar2: 'واجهات SaaS احترافية وتصميم فائق السرعة', en2: 'Professional SaaS interface & fast responsive design' },
]

function FeaturesModal({ lang, onClose }: { lang: Lang2; onClose: () => void }) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)' }}>
      <div className="w-full max-w-2xl rounded-2xl overflow-hidden max-h-[90vh] flex flex-col" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.1)' }} dir={isRtl ? 'rtl' : 'ltr'}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(225,29,106,0.12)' }}>
              <Icon name="sparkle" size={20} color="#E11D6A" />
            </div>
            <div>
              <h2 className="text-white font-bold" style={{ fontFamily: 'Playfair Display, serif', fontSize: 20 }}>
                {isRtl ? 'مميزات منصة سالونيكس' : 'Salonix Platform Features'}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
                {isRtl ? 'المنصة الأكثر شمولاً لصالونات التجميل في السعودية' : 'The most comprehensive salon platform in Saudi Arabia'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl transition-all" style={{ color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.05)' }} onMouseEnter={e => (e.currentTarget.style.color = '#fff')} onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}>
            <Icon name="x" size={18} />
          </button>
        </div>

        {/* Feature grid */}
        <div className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FEATURES.map((f, i) => (
              <div key={i} className="flex items-start gap-3 p-4 rounded-xl transition-all" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(225,29,106,0.2)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)')}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(225,29,106,0.08)' }}>
                  <Icon name={f.icon} size={17} color="#E11D6A" />
                </div>
                <div className="min-w-0">
                  <div className="text-white text-sm font-semibold" style={{ fontFamily: ff }}>{isRtl ? f.ar : f.en}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff, lineHeight: 1.5 }}>{isRtl ? f.ar2 : f.en2}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Install PWA */}
          <div className="mt-4 rounded-2xl p-5" style={{ background: 'linear-gradient(135deg, rgba(225,29,106,0.08), rgba(185,21,88,0.04))', border: '1px solid rgba(225,29,106,0.2)' }}>
            <div className="flex items-center gap-3 mb-2">
              <Icon name="download" size={18} color="#E11D6A" />
              <span className="text-white font-semibold text-sm" style={{ fontFamily: ff }}>
                {isRtl ? 'تثبيت التطبيق على جهازك' : 'Install App on Your Device'}
              </span>
            </div>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.45)', fontFamily: ff, lineHeight: 1.6 }}>
              {isRtl
                ? 'يمكنك تثبيت سالونيكس كتطبيق مستقل على هاتفك أو جهازك اللوحي أو الكمبيوتر. لا يحتاج متجر تطبيقات — فقط اضغط "إضافة إلى الشاشة الرئيسية" من المتصفح.'
                : 'Install Salonix as a standalone app on your phone, tablet, or computer. No app store needed — just tap "Add to Home Screen" from your browser.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── PWA Install Hook ─────────────────────────────────────────────────────────
function usePWAInstall() {
  const [prompt, setPrompt] = useState<any>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const handler = (e: any) => { e.preventDefault(); setPrompt(e) }
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', () => { setInstalled(true); setPrompt(null) })
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  async function install() {
    if (!prompt) return
    prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') setInstalled(true)
    setPrompt(null)
  }

  return { prompt, install, installed }
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, animClass, accent }: { icon: string; label: string; value: string; sub: string; animClass: string; accent?: boolean }) {
  return (
    <div className={`glass-card rounded-2xl px-5 py-4 ${animClass}`} style={{ minWidth: 196, maxWidth: 234 }}>
      <div className="flex items-center gap-2 mb-2">
        <Icon name={icon} size={16} color={accent ? '#E11D6A' : 'rgba(255,255,255,0.6)'} />
        <span className="text-xs font-medium" style={{ fontFamily: 'Outfit, sans-serif', color: 'rgba(255,255,255,0.6)', letterSpacing: '0.06em' }}>{label}</span>
      </div>
      <div className="text-3xl font-bold mb-1" style={{ fontFamily: 'Playfair Display, serif', color: accent ? '#E11D6A' : '#fff', textShadow: accent ? '0 0 20px rgba(225,29,106,0.4)' : undefined }}>{value}</div>
      <div className="text-xs" style={{ fontFamily: 'Outfit, sans-serif', color: 'rgba(255,255,255,0.45)' }}>{sub}</div>
    </div>
  )
}

// ─── Login Page ───────────────────────────────────────────────────────────────
function LoginPage() {
  const [lang, setLang] = useState<Lang2>('ar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [emailErr, setEmailErr] = useState('')
  const [passErr, setPassErr] = useState('')
  const [authErr, setAuthErr] = useState('')
  const [showFeatures, setShowFeatures] = useState(false)
  const { prompt, install } = usePWAInstall()
  const tx = T[lang]
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'

  useEffect(() => { document.documentElement.dir = tx.dir }, [lang, tx.dir])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setEmailErr(''); setPassErr(''); setAuthErr('')
    let err = false
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEmailErr(tx.emailErr); err = true }
    if (!password) { setPassErr(tx.passErr); err = true }
    if (err) return
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) setAuthErr(tx.authErr)
  }

  const brand = (
    <div className="relative flex flex-col justify-between overflow-hidden split-brand" style={{ flex: '0 0 55%', minHeight: '100vh' }}>
      <img src={SALON_IMG} alt="Luxury beauty salon" className="absolute inset-0 w-full h-full object-cover" style={{ filter: 'brightness(0.38) saturate(0.8)' }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(15,23,42,0.72) 0%, rgba(225,29,106,0.1) 50%, rgba(15,23,42,0.88) 100%)' }} />
      <div className="absolute bottom-0 left-0 right-0" style={{ height: 300, background: 'radial-gradient(ellipse at 40% 100%, rgba(225,29,106,0.2) 0%, transparent 70%)' }} />
      <div className="relative z-10 flex flex-col h-full p-10 justify-between" style={{ minHeight: '100vh' }}>
        <div className="flex items-center gap-3">
          <SalonixMark />
          <div>
            <div className="text-white font-bold" style={{ fontFamily: 'Playfair Display, serif', fontSize: 20 }}>Salonix</div>
            <div className="text-xs" style={{ fontFamily: 'Outfit, sans-serif', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em' }}>{tx.tagline}</div>
          </div>
        </div>
        <div>
          <h1 className="text-white mb-4 leading-tight" style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(30px, 3.2vw, 46px)', fontWeight: 600, whiteSpace: 'pre-line' }}>{tx.heading}</h1>
          <p className="mb-10" style={{ fontFamily: ff, color: 'rgba(255,255,255,0.5)', fontSize: 15, lineHeight: 1.7, maxWidth: 340 }}>{tx.sub}</p>
          <div className="flex flex-col gap-4" style={{ alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
            <StatCard icon="trending" label={tx.s1l} value={tx.s1v} sub={tx.s1s} animClass="animate-float-1" accent />
            <div className={isRtl ? 'mr-8' : 'ml-8'}>
              <StatCard icon="calendar" label={tx.s2l} value={tx.s2v} sub={tx.s2s} animClass="animate-float-2" />
            </div>
            <StatCard icon="whatsapp" label={tx.s3l} value={tx.s3v} sub={tx.s3s} animClass="animate-float-1" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-pulse-dot" style={{ background: '#22c55e' }} />
          <span className="text-xs" style={{ fontFamily: 'Outfit, sans-serif', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.06em' }}>{tx.sysOk}</span>
        </div>
      </div>
    </div>
  )

  const form = (
    <div className="relative flex flex-col justify-center items-center split-form" style={{ flex: '0 0 45%', minHeight: '100vh', background: '#0F172A' }}>
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.022) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
      <div className="absolute top-0 pointer-events-none" style={{ [isRtl ? 'left' : 'right']: 0, width: 300, height: 300, background: 'radial-gradient(circle at 80% 20%, rgba(225,29,106,0.1) 0%, transparent 70%)' }} />

      {/* Lang toggle */}
      <div className="absolute top-6 flex gap-1 rounded-xl p-1" style={{ [isRtl ? 'left' : 'right']: 24, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {(['ar', 'en'] as Lang2[]).map(l => (
          <button key={l} onClick={() => setLang(l)} className={`lang-btn px-3 py-1.5 rounded-lg text-xs font-semibold${lang === l ? ' active' : ''}`} style={{ fontFamily: 'Outfit, sans-serif' }}>
            {l === 'ar' ? 'عربي' : 'EN'}
          </button>
        ))}
      </div>

      <div className="relative z-10 w-full px-8 py-8" style={{ maxWidth: 420 }}>
        <div className="flex items-center gap-3 mb-8">
          <SalonixMark size={36} />
          <div>
            <span className="text-white font-bold" style={{ fontFamily: 'Playfair Display, serif', fontSize: 18 }}>Salonix</span>
            {isRtl && <span className="ms-2 text-sm" style={{ fontFamily: 'Noto Sans Arabic, sans-serif', color: 'rgba(255,255,255,0.4)' }}>سالونيكس</span>}
          </div>
        </div>

        <h2 className="text-white mb-1.5" style={{ fontFamily: 'Playfair Display, serif', fontSize: 26, fontWeight: 600 }}>{tx.welcome}</h2>
        <p className="mb-7" style={{ fontFamily: ff, color: 'rgba(255,255,255,0.42)', fontSize: 13 }}>{tx.wSub}</p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block mb-2 text-sm font-medium" style={{ fontFamily: ff, color: 'rgba(255,255,255,0.6)' }}>{tx.emailL}</label>
            <input type="email" value={email} onChange={e => { setEmail(e.target.value); setEmailErr('') }} placeholder={tx.emailP} className="input-field w-full rounded-xl px-4 py-3.5 text-white text-sm" style={{ fontFamily: 'Outfit, sans-serif' }} dir="ltr" autoComplete="email" />
            {emailErr && <p className="mt-1.5 text-xs" style={{ color: '#F87171', fontFamily: 'Outfit, sans-serif' }}>{emailErr}</p>}
          </div>
          <div>
            <label className="block mb-2 text-sm font-medium" style={{ fontFamily: ff, color: 'rgba(255,255,255,0.6)' }}>{tx.passL}</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={password} onChange={e => { setPassword(e.target.value); setPassErr('') }} placeholder={tx.passP} className="input-field w-full rounded-xl px-4 py-3.5 text-white text-sm" style={{ fontFamily: 'Outfit, sans-serif', [isRtl ? 'paddingLeft' : 'paddingRight']: 44 }} autoComplete="current-password" />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute top-1/2 -translate-y-1/2 p-1" style={{ [isRtl ? 'left' : 'right']: 10, color: 'rgba(255,255,255,0.35)' }}>
                <Icon name={showPass ? 'eye-off' : 'eye'} size={17} />
              </button>
            </div>
            {passErr && <p className="mt-1.5 text-xs" style={{ color: '#F87171', fontFamily: 'Outfit, sans-serif' }}>{passErr}</p>}
          </div>

          <div className={`flex ${isRtl ? 'justify-start' : 'justify-end'}`}>
            <a href="#" className="text-xs" style={{ fontFamily: ff, color: '#E11D6A', textDecoration: 'none' }}>{tx.forgot}</a>
          </div>

          {authErr && (
            <div className="px-4 py-3 rounded-xl text-xs flex items-center gap-2" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#F87171', fontFamily: ff }}>
              <Icon name="warning" size={13} color="#F87171" /> {authErr}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-rose w-full rounded-xl py-3.5 text-white font-semibold text-sm flex items-center justify-center gap-2" style={{ fontFamily: ff }}>
            {loading ? <><svg className="animate-spin" width="15" height="15" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.3)" strokeWidth="3" /><path d="M22 12a10 10 0 01-10 10" stroke="white" strokeWidth="3" strokeLinecap="round" /></svg>{tx.signing}</> : <><Icon name="signout" size={15} color="white" />{tx.signIn}</>}
          </button>

          {/* PWA install button */}
          {prompt && (
            <button type="button" onClick={install}
              className="w-full rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all"
              style={{ background: 'rgba(225,29,106,0.08)', border: '1px solid rgba(225,29,106,0.2)', color: '#E11D6A', fontFamily: ff }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(225,29,106,0.14)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(225,29,106,0.08)')}>
              <Icon name="download" size={15} color="#E11D6A" />
              {isRtl ? 'تثبيت التطبيق على جهازك' : 'Install App on Your Device'}
            </button>
          )}

          <p className="text-center text-sm" style={{ fontFamily: ff, color: 'rgba(255,255,255,0.35)' }}>
            {tx.noAcc}{' '}
            <a href="#" style={{ color: 'rgba(255,255,255,0.65)', textDecoration: 'underline', textUnderlineOffset: 3 }}>{tx.create}</a>
          </p>
        </form>

        <div className="mt-8 flex items-center gap-2">
          <span style={{ fontSize: 13 }}>🇸🇦</span>
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.18)', fontFamily: 'Outfit, sans-serif', letterSpacing: '0.04em' }}>{tx.compliance}</span>
        </div>
      </div>

      {/* Floating features button */}
      <button
        onClick={() => setShowFeatures(true)}
        className="absolute flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all"
        style={{
          bottom: 24, [isRtl ? 'left' : 'right']: 24,
          background: 'linear-gradient(135deg, #E11D6A, #B91558)',
          color: '#fff', fontFamily: ff,
          boxShadow: '0 4px 20px rgba(225,29,106,0.4), 0 0 0 0 rgba(225,29,106,0.3)',
          animation: 'pulse-float 3s ease-in-out infinite',
        }}
      >
        <Icon name="sparkle" size={15} color="white" />
        {tx.features}
      </button>
    </div>
  )

  return (
    <>
      {showFeatures && <FeaturesModal lang={lang} onClose={() => setShowFeatures(false)} />}
      <div className="flex" dir={tx.dir} style={{ minHeight: '100vh', background: '#0F172A' }}>
        <style>{`
          @keyframes pulse-float { 0%,100%{transform:translateY(0) scale(1);box-shadow:0 4px 20px rgba(225,29,106,0.4)} 50%{transform:translateY(-4px) scale(1.02);box-shadow:0 8px 28px rgba(225,29,106,0.5)} }
          @media(max-width:900px){.split-brand{display:none!important}.split-form{flex:1!important}}
        `}</style>
        {isRtl ? <>{form}{brand}</> : <>{brand}{form}</>}
      </div>
    </>
  )
}

import { ToastProvider } from './components/ui'
import { ThemeProvider } from './contexts/ThemeContext'

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [salon, setSalon] = useState<SalonSettings | null>(null)
  const [lang, setLang] = useState<Lang2>('ar')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      supabase.from('salon_settings').select('*').limit(1).maybeSingle().then(({ data }) => setSalon(data))
    }
  }, [session])

  if (session === undefined) {
    return <div className="flex items-center justify-center h-screen" style={{ background: '#0F172A' }}><div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: '#E11D6A', borderTopColor: 'transparent' }} /></div>
  }

  if (!session) return <LoginPage />

  return (
    <ThemeProvider>
      <ToastProvider>
        <AppShell lang={lang} setLang={setLang} salon={salon}>
          {(page, l) => {
            switch (page) {
              case 'dashboard': return <DashboardPage lang={l} />
              case 'appointments': return <AppointmentsPage lang={l} />
              case 'calendar': return <CalendarPage lang={l} />
              case 'create-invoice': return <CreateInvoicePage lang={l} />
              case 'pos': return <POSPage lang={l} />
              case 'invoices': return <InvoicesPage lang={l} />
              case 'customers': return <CustomersPage lang={l} />
              case 'automations': return <AutomationsPage lang={l} />
              case 'staff': return <StaffPage lang={l} />
              case 'services': return <ServicesPage lang={l} />
              case 'inventory': return <InventoryPage lang={l} />
              case 'reports': return <ReportsPage lang={l} />
              case 'settings': return <SettingsPage lang={l} />
              default: return <DashboardPage lang={l} />
            }
          }}
        </AppShell>
      </ToastProvider>
    </ThemeProvider>
  )
}

