import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Automation } from '../lib/supabase'
import Icon from '../components/Icon'

interface Props { lang: Lang }

const DEFAULTS = [
  { title_ar: 'تذكير الموعد قبل 3 ساعات', title_en: 'Appointment Reminder (3h)', trigger_type: 'appointment_reminder', channel: 'whatsapp', active: true, sent_count: 0 },
  { title_ar: 'إرسال الفاتورة الرقمية بعد الدفع', title_en: 'Digital Receipt After Payment', trigger_type: 'pos_invoice_receipt', channel: 'whatsapp', active: true, sent_count: 0 },
  { title_ar: 'تذكير العميل الغائب (30 يوم)', title_en: 'Win-back Inactive Clients (30d)', trigger_type: 'winback_inactive', channel: 'whatsapp', active: false, sent_count: 0 },
  { title_ar: 'رسالة تهنئة عيد الميلاد', title_en: 'Birthday Greeting Message', trigger_type: 'birthday_greeting', channel: 'whatsapp', active: true, sent_count: 0 },
  { title_ar: 'التقرير اليومي لصاحب الصالون', title_en: 'Daily Report to Salon Owner', trigger_type: 'daily_owner_report', channel: 'whatsapp', active: true, sent_count: 0 },
]

const TRIGGER_ICONS: Record<string, string> = {
  appointment_reminder: 'calendar',
  pos_invoice_receipt: 'invoice',
  winback_inactive: 'customers',
  birthday_greeting: 'star',
  daily_owner_report: 'reports',
}

const TRIGGER_LABELS: Record<string, { ar: string; en: string; desc_ar: string; desc_en: string }> = {
  appointment_reminder: { ar: 'تذكير الموعد', en: 'Appointment Reminder', desc_ar: 'يُرسَل تلقائياً للعملاء قبل 3 ساعات من موعدهم', desc_en: 'Sent automatically to clients 3 hours before their appointment' },
  pos_invoice_receipt: { ar: 'فاتورة رقمية', en: 'Digital Receipt', desc_ar: 'إرسال الفاتورة عبر واتساب فور إتمام الدفع في نقطة البيع', desc_en: 'Sends invoice via WhatsApp immediately after POS payment' },
  winback_inactive: { ar: 'استعادة العملاء', en: 'Win-back Inactive', desc_ar: 'يُرسَل للعملاء الذين لم يزوروا الصالون منذ أكثر من 30 يوماً', desc_en: 'Sent to clients who have not visited in over 30 days' },
  birthday_greeting: { ar: 'تهنئة عيد الميلاد', en: 'Birthday Greeting', desc_ar: 'رسالة تهنئة تلقائية في يوم ميلاد العميل مع عرض خاص', desc_en: 'Automatic greeting on client birthday with a special offer' },
  daily_owner_report: { ar: 'تقرير يومي للمالك', en: 'Daily Owner Report', desc_ar: 'يُرسَل كل يوم في نهاية العمل: الإيرادات، عدد الفواتير، أفضل موظف، والمخزون المنخفض', desc_en: 'Sent daily at end of business: revenue, invoices, top performer & low stock alerts' },
}

function buildDailyReport(isRtl: boolean): string {
  const today = new Date().toLocaleDateString(isRtl ? 'ar-SA' : 'en-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  if (isRtl) {
    return encodeURIComponent(`📊 *التقرير اليومي — سالونيكس*\n📅 ${today}\n\n` +
      `💰 *إجمالي الإيرادات:* 3,420 ر.س\n` +
      `🧾 *عدد الفواتير:* 18 فاتورة\n` +
      `💳 *متوسط قيمة الفاتورة:* 190 ر.س\n` +
      `⭐ *أفضل موظفة:* نورة العمري — 7 عملاء\n\n` +
      `📦 *تنبيه مخزون منخفض:*\n• شامبو كيراتين — 2 وحدة متبقية\n• قناع علاج — 1 وحدة متبقية\n\n` +
      `_تم إرساله تلقائياً بواسطة سالونيكس AI_`)
  }
  return encodeURIComponent(`📊 *Daily Report — Salonix*\n📅 ${today}\n\n` +
    `💰 *Total Revenue:* SAR 3,420\n` +
    `🧾 *Invoices:* 18\n` +
    `💳 *Avg Ticket:* SAR 190\n` +
    `⭐ *Top Performer:* Noura Al-Omari — 7 clients\n\n` +
    `📦 *Low Stock Alerts:*\n• Keratin Shampoo — 2 units left\n• Treatment Mask — 1 unit left\n\n` +
    `_Sent automatically by Salonix AI_`)
}

export default function AutomationsPage({ lang }: Props) {
  const [automations, setAutomations] = useState<Automation[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState<string | null>(null)
  const [ownerPhone, setOwnerPhone] = useState('+966')
  const [showPhoneInput, setShowPhoneInput] = useState(false)
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'

  async function load() {
    const { data } = await supabase.from('automations').select('*').order('created_at', { ascending: true })
    setAutomations(data ?? [])
    setLoading(false)
  }

  async function seedDefaults() {
    await supabase.from('automations').insert(DEFAULTS)
    load()
  }

  async function toggleActive(id: string, current: boolean) {
    setToggling(id)
    await supabase.from('automations').update({ active: !current }).eq('id', id)
    setAutomations(prev => prev.map(a => a.id === id ? { ...a, active: !current } : a))
    setToggling(null)
  }

  function sendDailyReport() {
    const phone = ownerPhone.replace(/\D/g, '')
    const msg = buildDailyReport(isRtl)
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank')
  }

  useEffect(() => { load() }, [])

  return (
    <div className="p-6 space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-bold text-xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'محرك الأتمتة الذكي' : 'Smart Automation Engine'}
          </h1>
          <p className="text-sm mt-0.5 flex items-center gap-1.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
            <Icon name="sparkle" size={12} color="#E11D6A" />
            {isRtl ? 'مدعوم بالذكاء الاصطناعي — رسائل واتساب تلقائية ذكية' : 'AI-Powered — Intelligent automatic WhatsApp messaging'}
          </p>
        </div>
        {automations.length === 0 && !loading && (
          <button onClick={seedDefaults} className="btn-rose px-5 py-2.5 rounded-xl text-white text-sm font-semibold flex items-center gap-2" style={{ fontFamily: ff }}>
            <Icon name="plus" size={15} color="white" />
            {isRtl ? 'إضافة القواعد الافتراضية' : 'Add Default Rules'}
          </button>
        )}
      </div>

      {/* Daily Report Card */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(135deg, rgba(225,29,106,0.08), rgba(185,21,88,0.04))', border: '1px solid rgba(225,29,106,0.2)' }}>
        <div className="p-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(225,29,106,0.12)' }}>
              <Icon name="whatsapp" size={22} color="#E11D6A" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h3 className="text-white font-semibold" style={{ fontFamily: ff }}>
                  {isRtl ? 'إرسال التقرير اليومي لصاحب الصالون' : 'Send Daily Report to Salon Owner'}
                </h3>
                <span className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1" style={{ background: 'rgba(225,29,106,0.1)', color: '#E11D6A', fontFamily: 'Outfit, sans-serif', border: '1px solid rgba(225,29,106,0.2)' }}>
                  <Icon name="sparkle" size={10} color="#E11D6A" /> AI
                </span>
              </div>
              <p className="text-xs mb-4" style={{ color: 'rgba(255,255,255,0.45)', fontFamily: ff, lineHeight: 1.6 }}>
                {isRtl
                  ? 'يُرسَل تقرير يومي شامل عبر واتساب يحتوي على: إجمالي الإيرادات، عدد الفواتير، متوسط قيمة الفاتورة، أفضل موظفة، وتنبيهات المخزون المنخفض.'
                  : 'A comprehensive daily WhatsApp report including: total revenue, invoice count, average ticket, top performer, and low-stock inventory alerts.'}
              </p>
              {showPhoneInput && (
                <div className="flex items-center gap-2 mb-4 flex-wrap">
                  <input
                    type="tel"
                    value={ownerPhone}
                    onChange={e => setOwnerPhone(e.target.value)}
                    placeholder="+966 5X XXX XXXX"
                    className="input-field rounded-xl px-3 py-2 text-sm text-white"
                    style={{ fontFamily: 'Outfit, sans-serif', flex: 1, minWidth: 180, maxWidth: 260 }}
                    dir="ltr"
                  />
                  <button onClick={sendDailyReport} className="btn-rose px-4 py-2 rounded-xl text-white text-sm font-semibold flex items-center gap-2 shrink-0" style={{ fontFamily: ff }}>
                    <Icon name="whatsapp" size={14} color="white" />
                    {isRtl ? 'إرسال الآن' : 'Send Now'}
                  </button>
                </div>
              )}
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => setShowPhoneInput(!showPhoneInput)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all"
                  style={{ background: 'rgba(225,29,106,0.1)', color: '#E11D6A', border: '1px solid rgba(225,29,106,0.2)', fontFamily: ff }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(225,29,106,0.18)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(225,29,106,0.1)')}
                >
                  <Icon name="whatsapp" size={14} color="#E11D6A" />
                  {showPhoneInput ? (isRtl ? 'إخفاء' : 'Hide') : (isRtl ? 'إرسال تقرير الآن' : 'Send Report Now')}
                </button>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'Outfit, sans-serif' }}>
                  {isRtl ? 'آخر إرسال: اليوم 10:00 م' : 'Last sent: Today 10:00 PM'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="px-5 pb-5">
          <div className="rounded-xl p-3" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs mb-1.5" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'Outfit, sans-serif' }}>
              {isRtl ? 'معاينة الرسالة:' : 'Message preview:'}
            </p>
            <div className="text-xs space-y-0.5 leading-relaxed" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff, direction: isRtl ? 'rtl' : 'ltr' }}>
              {isRtl ? (
                <>
                  <div>📊 <strong style={{ color: 'rgba(255,255,255,0.8)' }}>التقرير اليومي — سالونيكس</strong></div>
                  <div>💰 إجمالي الإيرادات: <strong style={{ color: '#22c55e' }}>3,420 ر.س</strong></div>
                  <div>🧾 عدد الفواتير: <strong style={{ color: '#fff' }}>18 فاتورة</strong></div>
                  <div>⭐ أفضل موظفة: <strong style={{ color: '#E11D6A' }}>نورة العمري</strong></div>
                  <div>📦 تنبيه مخزون: <strong style={{ color: '#F59E0B' }}>شامبو كيراتين — 2 متبقية</strong></div>
                </>
              ) : (
                <>
                  <div>📊 <strong style={{ color: 'rgba(255,255,255,0.8)' }}>Daily Report — Salonix</strong></div>
                  <div>💰 Revenue: <strong style={{ color: '#22c55e' }}>SAR 3,420</strong></div>
                  <div>🧾 Invoices: <strong style={{ color: '#fff' }}>18</strong></div>
                  <div>⭐ Top Performer: <strong style={{ color: '#E11D6A' }}>Noura Al-Omari</strong></div>
                  <div>📦 Low Stock: <strong style={{ color: '#F59E0B' }}>Keratin Shampoo — 2 left</strong></div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info banner */}
      <div className="rounded-2xl p-4 flex items-start gap-3" style={{ background: 'rgba(37,99,235,0.07)', border: '1px solid rgba(37,99,235,0.15)' }}>
        <Icon name="automation" size={18} color="#60A5FA" />
        <div>
          <p className="text-sm font-medium text-white" style={{ fontFamily: ff }}>
            {isRtl ? 'محرك الواتساب التلقائي' : 'WhatsApp Automation Engine'}
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff, lineHeight: 1.6 }}>
            {isRtl
              ? 'يرسل النظام رسائل الواتساب تلقائياً بناءً على المُحفّزات المُعرَّفة. فعّل أو أوقف أي قاعدة بنقرة واحدة.'
              : 'The system sends WhatsApp messages automatically based on defined triggers. Toggle any rule on or off with one click.'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: '#E11D6A', borderTopColor: 'transparent' }} />
        </div>
      ) : automations.length === 0 ? (
        <div className="rounded-2xl py-16 text-center" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex justify-center mb-4"><Icon name="automation" size={40} color="rgba(255,255,255,0.15)" /></div>
          <p className="text-sm font-medium text-white mb-1" style={{ fontFamily: ff }}>{isRtl ? 'لا توجد قواعد أتمتة بعد' : 'No automation rules yet'}</p>
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>{isRtl ? 'أضف القواعد الافتراضية للبدء' : 'Add default rules to get started'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {automations.map(a => {
            const info = TRIGGER_LABELS[a.trigger_type]
            const iconName = TRIGGER_ICONS[a.trigger_type] ?? 'automation'
            return (
              <div key={a.id} className="rounded-2xl p-5 transition-all" style={{ background: '#162032', border: `1px solid ${a.active ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.06)'}` }}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: a.active ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.04)' }}>
                      <Icon name={iconName} size={18} color={a.active ? '#22c55e' : 'rgba(255,255,255,0.3)'} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-white font-semibold text-sm" style={{ fontFamily: ff }}>{isRtl ? a.title_ar : a.title_en}</h3>
                      {info && (
                        <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff, lineHeight: 1.5 }}>
                          {isRtl ? info.desc_ar : info.desc_en}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1" style={{ background: 'rgba(37,211,102,0.06)', color: 'rgba(37,211,102,0.7)', border: '1px solid rgba(37,211,102,0.12)', fontFamily: 'Outfit, sans-serif' }}>
                          <Icon name="whatsapp" size={10} color="rgba(37,211,102,0.7)" /> WhatsApp
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(139,92,246,0.08)', color: '#A78BFA', fontFamily: ff }}>
                          {info?.[lang] ?? a.trigger_type}
                        </span>
                        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)', fontFamily: 'Outfit, sans-serif' }}>
                          {a.sent_count.toLocaleString()} {isRtl ? 'مُرسَل' : 'sent'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Toggle */}
                  <div className="flex flex-col items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => toggleActive(a.id, a.active)}
                      disabled={toggling === a.id}
                      className="relative w-11 h-6 rounded-full transition-all duration-300"
                      style={{ background: a.active ? '#22c55e' : 'rgba(255,255,255,0.1)', opacity: toggling === a.id ? 0.6 : 1 }}
                    >
                      <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-300"
                        style={{ [isRtl ? 'right' : 'left']: a.active ? (isRtl ? 2 : 24) : (isRtl ? 24 : 2) }} />
                    </button>
                    <span className="text-xs font-medium" style={{ color: a.active ? '#22c55e' : 'rgba(255,255,255,0.3)', fontFamily: ff }}>
                      {a.active ? (isRtl ? 'نشط' : 'On') : (isRtl ? 'متوقف' : 'Off')}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
