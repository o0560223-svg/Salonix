import { useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, SalonSettings } from '../lib/supabase'
import Icon from './Icon'
import { Button, Badge } from './ui'
import { useTheme } from '../contexts/ThemeContext'

export type Page =
  | 'dashboard' | 'appointments' | 'calendar' | 'pos' | 'create-invoice' | 'invoices' | 'customers'
  | 'automations' | 'staff' | 'services' | 'inventory' | 'reports' | 'settings'

interface Props {
  lang: Lang
  setLang: (l: Lang) => void
  salon: SalonSettings | null
  children: (page: Page, lang: Lang) => React.ReactNode
}

interface NavSection {
  titleAr: string
  titleEn: string
  items: Array<{ id: Page; icon: string; ar: string; en: string }>
}

const NAV_SECTIONS: NavSection[] = [
  {
    titleAr: 'العمليات',
    titleEn: 'OPERATIONS',
    items: [
      { id: 'dashboard', icon: 'dashboard', ar: 'الرئيسية', en: 'Dashboard' },
      { id: 'appointments', icon: 'calendar', ar: 'المواعيد', en: 'Appointments' },
      { id: 'calendar', icon: 'calendar', ar: 'التقويم', en: 'Calendar' },
      { id: 'pos', icon: 'pos', ar: 'نقطة البيع', en: 'Point of Sale' },
    ],
  },
  {
    titleAr: 'الفواتير والمالية',
    titleEn: 'FINANCIALS',
    items: [
      { id: 'create-invoice', icon: 'invoice', ar: 'فاتورة جديدة', en: 'New Invoice' },
      { id: 'invoices', icon: 'invoice', ar: 'الفواتير والحسابات', en: 'Invoices' },
    ],
  },
  {
    titleAr: 'العملاء والخدمات',
    titleEn: 'CATALOG & CLIENTS',
    items: [
      { id: 'customers', icon: 'customers', ar: 'العملاء', en: 'Customers' },
      { id: 'staff', icon: 'staff', ar: 'الموظفون', en: 'Staff' },
      { id: 'services', icon: 'scissors', ar: 'الخدمات', en: 'Services' },
      { id: 'inventory', icon: 'inventory', ar: 'المخزون', en: 'Inventory' },
    ],
  },
  {
    titleAr: 'النظام والتقارير',
    titleEn: 'SYSTEM & REPORTS',
    items: [
      { id: 'automations', icon: 'automation', ar: 'الأتمتة', en: 'Automations' },
      { id: 'reports', icon: 'reports', ar: 'التقارير', en: 'Reports' },
      { id: 'settings', icon: 'settings', ar: 'الإعدادات', en: 'Settings' },
    ],
  },
]

function SalonixMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <rect width="40" height="40" rx="10" fill="#E11D6A" />
      <path d="M20 8C20 8 12 13 12 20C12 24.4183 15.5817 28 20 28C24.4183 28 28 24.4183 28 20C28 13 20 8 20 8Z" fill="white" opacity="0.9" />
      <circle cx="20" cy="32" r="2" fill="white" opacity="0.7" />
    </svg>
  )
}

export default function AppShell({ lang, setLang, salon, children }: Props) {
  const [page, setPage] = useState<Page>('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { theme, toggleTheme, isDark } = useTheme()

  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const salonName = salon ? (isRtl ? salon.salon_name_ar : salon.salon_name_en) : (isRtl ? 'صالون التجميل' : 'Beauty Salon')

  // Theme-aware colors
  const sidebarBg = isDark ? '#0F172A' : '#FFFFFF'
  const headerBg = isDark ? '#0F172A' : '#FFFFFF'
  const mainBg = isDark ? '#0B1120' : '#F8FAFC'
  const borderColor = isDark ? 'rgba(255,255,255,0.06)' : '#E2E8F0'
  const navActiveText = isDark ? 'text-white' : 'text-slate-900'
  const navInactiveText = isDark ? 'text-white/50' : 'text-slate-500'

  async function handleSignOut() { await supabase.auth.signOut() }

  const handleNavClick = (id: Page) => {
    setPage(id)
    setMobileOpen(false)
  }

  const renderNavContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div
        className="flex items-center justify-between px-4 py-4 shrink-0"
        style={{ borderBottom: `1px solid ${borderColor}`, minHeight: 64 }}
      >
        <div className="flex items-center gap-3">
          <SalonixMark size={32} />
          {(!collapsed || isMobile) && (
            <div className="overflow-hidden">
              <div
                className="font-semibold text-base whitespace-nowrap"
                style={{ fontFamily: 'Playfair Display, serif', color: isDark ? '#ffffff' : '#0F172A' }}
              >
                Salonix
              </div>
              <div
                className="text-xs whitespace-nowrap"
                style={{ fontFamily: 'Outfit, sans-serif', color: isDark ? 'rgba(255,255,255,0.4)' : '#94A3B8' }}
              >
                منصة إدارة الصالونات
              </div>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-2 rounded-lg"
            style={{ color: isDark ? 'rgba(255,255,255,0.5)' : '#94A3B8' }}
          >
            <Icon name="x" size={20} />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 py-3 px-2 overflow-y-auto space-y-4">
        {NAV_SECTIONS.map((sec, sIdx) => (
          <div key={sIdx} className="space-y-1">
            {(!collapsed || isMobile) && (
              <div
                className="px-3 text-[10px] font-bold tracking-wider uppercase mb-1.5"
                style={{ fontFamily: ff, color: isDark ? 'rgba(255,255,255,0.3)' : '#94A3B8' }}
              >
                {isRtl ? sec.titleAr : sec.titleEn}
              </div>
            )}
            {sec.items.map((item) => {
              const active = page === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed && !isMobile ? (isRtl ? item.ar : item.en) : undefined}
                  className={`w-full flex items-center gap-3 py-2.5 px-3 rounded-xl transition-all duration-150 text-start`}
                  style={{
                    justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
                    background: active
                      ? isDark ? 'rgba(225,29,106,0.15)' : 'rgba(225,29,106,0.08)'
                      : 'transparent',
                    color: active
                      ? '#E11D6A'
                      : isDark ? 'rgba(255,255,255,0.5)' : '#64748B',
                    border: active
                      ? `1px solid ${isDark ? 'rgba(225,29,106,0.3)' : 'rgba(225,29,106,0.2)'}`
                      : '1px solid transparent',
                    fontWeight: active ? 600 : 400,
                  }}
                  onMouseEnter={(e) => {
                    if (!active) {
                      e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9'
                      e.currentTarget.style.color = isDark ? '#ffffff' : '#0F172A'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!active) {
                      e.currentTarget.style.background = 'transparent'
                      e.currentTarget.style.color = isDark ? 'rgba(255,255,255,0.5)' : '#64748B'
                    }
                  }}
                >
                  <Icon name={item.icon} size={18} color={active ? '#E11D6A' : 'currentColor'} />
                  {(!collapsed || isMobile) && (
                    <span className="text-sm whitespace-nowrap" style={{ fontFamily: ff }}>
                      {isRtl ? item.ar : item.en}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Footer Sign out */}
      <div
        className="shrink-0 p-3"
        style={{ borderTop: `1px solid ${borderColor}` }}
      >
        <button
          onClick={handleSignOut}
          title={collapsed && !isMobile ? (isRtl ? 'خروج' : 'Sign Out') : undefined}
          className="w-full flex items-center gap-3 py-2.5 px-3 rounded-xl transition-all"
          style={{
            justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
            color: isDark ? 'rgba(255,255,255,0.4)' : '#94A3B8',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#ef4444'
            e.currentTarget.style.background = 'rgba(239,68,68,0.08)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = isDark ? 'rgba(255,255,255,0.4)' : '#94A3B8'
            e.currentTarget.style.background = 'transparent'
          }}
        >
          <Icon name="signout" size={17} color="currentColor" />
          {(!collapsed || isMobile) && (
            <span className="text-sm font-medium" style={{ fontFamily: ff }}>
              {isRtl ? 'تسجيل الخروج' : 'Sign Out'}
            </span>
          )}
        </button>
      </div>
    </div>
  )

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex h-screen overflow-hidden" style={{ background: mainBg, fontFamily: ff }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex flex-col h-full shrink-0 transition-all duration-300 overflow-hidden"
        style={{
          width: collapsed ? 64 : 240,
          background: sidebarBg,
          borderRight: isRtl ? 'none' : `1px solid ${borderColor}`,
          borderLeft: isRtl ? `1px solid ${borderColor}` : 'none',
          boxShadow: isDark ? 'none' : '2px 0 12px rgba(0,0,0,0.04)',
        }}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer Slide-over */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Overlay backdrop */}
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          {/* Drawer container */}
          <div
            className="relative flex flex-col w-72 max-w-[80vw] h-full z-10 animate-modal-in shadow-2xl"
            style={{
              background: sidebarBg,
              borderRight: isRtl ? 'none' : `1px solid ${borderColor}`,
              borderLeft: isRtl ? `1px solid ${borderColor}` : 'none',
            }}
          >
            {renderNavContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header
          className="flex items-center justify-between px-4 shrink-0"
          style={{
            height: 64,
            background: headerBg,
            borderBottom: `1px solid ${borderColor}`,
            boxShadow: isDark ? 'none' : '0 1px 8px rgba(0,0,0,0.05)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            {/* Desktop collapse toggle */}
            <Button onClick={() => setCollapsed(!collapsed)} variant="ghost" size="sm" className="hidden md:flex p-2 rounded-xl shrink-0" aria-label="Toggle collapse">
              <Icon name="menu" size={18} color={isDark ? undefined : '#475569'} />
            </Button>
            {/* Mobile menu trigger */}
            <Button onClick={() => setMobileOpen(true)} variant="ghost" size="sm" className="md:hidden p-2 rounded-xl shrink-0" aria-label="Open menu">
              <Icon name="menu" size={18} color={isDark ? undefined : '#475569'} />
            </Button>

            {/* Salon Name badge */}
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="text-sm font-semibold truncate"
                style={{ fontFamily: ff, color: isDark ? '#ffffff' : '#0F172A' }}
              >
                {salonName}
              </span>
              {salon?.cr_number && (
                <span
                  className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-lg font-mono"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9',
                    color: isDark ? 'rgba(255,255,255,0.4)' : '#64748B',
                    border: `1px solid ${borderColor}`,
                  }}
                >
                  CR: {salon.cr_number}
                </span>
              )}
              <Badge variant="warning" dot className="hidden lg:inline-flex text-xs">
                {isRtl ? 'الفوترة (قيد التطوير)' : 'ZATCA (Under Dev)'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Enterprise badge */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#E11D6A]/10 border border-[#E11D6A]/20">
              <Icon name="sparkle" size={13} color="#E11D6A" />
              <span className="text-xs font-semibold text-[#E11D6A]">Enterprise</span>
            </div>

            {/* ── Theme Toggle Button ── */}
            <button
              onClick={toggleTheme}
              title={isDark ? (isRtl ? 'التبديل للوضع الفاتح' : 'Switch to Light Mode') : (isRtl ? 'التبديل للوضع الداكن' : 'Switch to Dark Mode')}
              className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 shrink-0"
              style={{
                background: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                border: `1px solid ${borderColor}`,
              }}
            >
              {isDark ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {/* Lang toggle */}
            <div
              className="flex gap-1 rounded-xl p-1"
              style={{
                background: isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9',
                border: `1px solid ${borderColor}`,
              }}
            >
              {(['ar', 'en'] as Lang[]).map(l => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`lang-btn px-2.5 py-1 rounded-lg text-xs font-bold ${lang === l ? 'active' : ''}`}
                  style={{ fontFamily: 'Outfit, sans-serif' }}
                >
                  {l === 'ar' ? 'عربي' : 'EN'}
                </button>
              ))}
            </div>

            {/* User avatar */}
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 shadow-lg shadow-[#E11D6A]/20"
              style={{ background: 'linear-gradient(135deg, #E11D6A, #B91558)', color: '#fff' }}
            >
              {salonName.charAt(0)}
            </div>
          </div>
        </header>

        {/* Dynamic Page Component */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6" style={{ background: mainBg }}>
          {children(page, lang)}
        </main>
      </div>
    </div>
  )
}

