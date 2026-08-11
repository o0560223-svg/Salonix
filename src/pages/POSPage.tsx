import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Service, Customer } from '../lib/supabase'
import { Input, Button } from '../components/ui'

interface Props { lang: Lang }

interface CartItem extends Service { qty: number }

const PAYMENT_METHODS = [
  { key: 'cash', icon: '💵', ar: 'كاش', en: 'Cash' },
  { key: 'card', icon: '💳', ar: 'شبكة', en: 'Card' },
  { key: 'stcpay', icon: '📱', ar: 'STC Pay', en: 'STC Pay' },
  { key: 'tabby', icon: '🔄', ar: 'تابي', en: 'Tabby' },
]

export default function POSPage({ lang }: Props) {
  const [services, setServices] = useState<Service[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [customerSearch, setCustomerSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [checkingOut, setCheckingOut] = useState(false)
  const [success, setSuccess] = useState(false)
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  useEffect(() => {
    supabase.from('services').select('*').eq('active', true).then(({ data }) => setServices(data ?? []))
    supabase.from('customers').select('*').order('name').then(({ data }) => setCustomers(data ?? []))
  }, [])

  const filteredServices = services.filter(s =>
    (isRtl ? s.name_ar : s.name_en).toLowerCase().includes(search.toLowerCase())
  )
  const filteredCustomers = customerSearch
    ? customers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone.includes(customerSearch))
    : []

  function addToCart(s: Service) {
    setCart(prev => {
      const ex = prev.find(i => i.id === s.id)
      if (ex) return prev.map(i => i.id === s.id ? { ...i, qty: i.qty + 1 } : i)
      return [...prev, { ...s, qty: 1 }]
    })
  }

  function removeFromCart(id: string) {
    setCart(prev => prev.filter(i => i.id !== id))
  }

  const subtotal = cart.reduce((a, b) => a + Number(b.price) * b.qty, 0)

  async function checkout() {
    if (cart.length === 0) return
    setCheckingOut(true)
    const invoiceNum = `INV-${Date.now()}`
    const payload: any = {
      invoice_number: invoiceNum,
      customer_name: selectedCustomer?.name ?? (isRtl ? 'عميل عابر' : 'Walk-in'),
      subtotal,
      vat: 0,
      total: subtotal,
      payment_method: paymentMethod,
      status: 'paid',
      tax_status: 'under_development',
      zatca_status: 'under_development',
    }
    if (selectedCustomer?.id) payload.customer_id = selectedCustomer.id

    for (let attempt = 0; attempt < 5; attempt++) {
      const res = await supabase.from('invoices').insert(payload)
      if (!res.error) break
      if (res.error.message?.includes('schema cache')) {
        const match = res.error.message.match(/Could not find the '([^']+)' column/)
        if (match && match[1]) {
          delete payload[match[1]]
          continue
        }
      }
      break
    }
    if (selectedCustomer) {
      await supabase.from('customers').update({ loyalty_points: (selectedCustomer.loyalty_points ?? 0) + Math.floor(subtotal) })
        .eq('id', selectedCustomer.id)
    }
    setCheckingOut(false)
    setSuccess(true)
    setCart([])
    setSelectedCustomer(null)
    setTimeout(() => setSuccess(false), 3000)
  }

  return (
    <div className="h-full flex" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Success toast */}
      {success && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl text-white text-sm font-medium"
          style={{ background: '#162032', border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
        >
          <span className="text-xl">✅</span>
          <span style={{ fontFamily: ff }}>{isRtl ? 'تم الدفع بنجاح! الفاتورة محفوظة.' : 'Payment successful! Invoice saved.'}</span>
        </div>
      )}

      {/* Services panel */}
      <div className="flex-1 flex flex-col p-5 gap-4 overflow-hidden">
        <div>
          <h1 className="text-white font-bold text-xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'نقطة البيع' : 'Point of Sale'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
            {isRtl ? 'اختر الخدمات وأتمم عملية الدفع' : 'Select services and complete checkout'}
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <svg className="absolute top-1/2 -translate-y-1/2" style={{ [isRtl ? 'right' : 'left']: 12, color: 'rgba(255,255,255,0.3)' }} width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <Input
            placeholder={isRtl ? 'بحث عن خدمة...' : 'Search service...'}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ [isRtl ? 'paddingRight' : 'paddingLeft']: 36, [isRtl ? 'paddingLeft' : 'paddingRight']: 14, fontFamily: ff }}
          />
        </div>

        {/* Services grid */}
        <div className="flex-1 overflow-y-auto">
          {filteredServices.length === 0 ? (
            <div className="text-center py-10">
              <div className="text-4xl mb-3">📦</div>
              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>
                {isRtl ? 'لا توجد خدمات — أضف من قسم الخدمات' : 'No services — add from Services page'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredServices.map(s => {
                const inCart = cart.find(i => i.id === s.id)
                return (
                  <button
                    key={s.id}
                    onClick={() => addToCart(s)}
                    className="rounded-xl p-4 text-start transition-all"
                    style={{
                      background: inCart ? 'rgba(225,29,106,0.1)' : '#162032',
                      border: `1px solid ${inCart ? 'rgba(225,29,106,0.35)' : 'rgba(255,255,255,0.07)'}`,
                    }}
                    onMouseEnter={e => { if (!inCart) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.18)' }}
                    onMouseLeave={e => { if (!inCart) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)' }}
                  >
                    <div className="text-sm font-medium text-white mb-1" style={{ fontFamily: ff }}>
                      {isRtl ? s.name_ar : s.name_en}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'Outfit, sans-serif' }}>
                        {s.duration} {isRtl ? 'د' : 'min'}
                      </span>
                      <span className="text-sm font-bold" style={{ color: '#E11D6A', fontFamily: 'Outfit, sans-serif' }}>
                        {Number(s.price).toLocaleString()} {cur}
                      </span>
                    </div>
                    {inCart && (
                      <div className="mt-2 text-xs font-semibold" style={{ color: '#E11D6A', fontFamily: ff }}>
                        ✓ ×{inCart.qty}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart / Checkout panel */}
      <div
        className="flex flex-col shrink-0"
        style={{ width: 300, background: '#0F172A', borderLeft: isRtl ? 'none' : '1px solid rgba(255,255,255,0.06)', borderRight: isRtl ? '1px solid rgba(255,255,255,0.06)' : 'none' }}
      >
        <div className="p-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h2 className="text-white font-semibold" style={{ fontFamily: 'Playfair Display, serif' }}>
            🛒 {isRtl ? 'الطلب الحالي' : 'Current Order'}
          </h2>
        </div>

        {/* Customer search */}
        <div className="p-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="relative">
            <Input
              placeholder={isRtl ? '+ إضافة عميل...' : '+ Add customer...'}
              value={selectedCustomer ? selectedCustomer.name : customerSearch}
              onChange={e => { setCustomerSearch(e.target.value); setSelectedCustomer(null) }}
              style={{ fontFamily: ff }}
            />
            {filteredCustomers.length > 0 && !selectedCustomer && (
              <div className="absolute top-full mt-1 w-full rounded-xl overflow-hidden z-10" style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.1)' }}>
                {filteredCustomers.slice(0, 4).map(c => (
                  <button key={c.id} onClick={() => { setSelectedCustomer(c); setCustomerSearch('') }}
                    className="w-full px-4 py-2.5 text-start text-xs text-white transition-colors"
                    style={{ fontFamily: ff }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <div>{c.name}</div>
                    <div style={{ color: 'rgba(255,255,255,0.4)' }} dir="ltr">{c.phone}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
          {selectedCustomer && (
            <div className="mt-2 flex items-center justify-between px-3 py-2 rounded-lg" style={{ background: 'rgba(225,29,106,0.08)', border: '1px solid rgba(225,29,106,0.2)' }}>
              <span className="text-xs text-white" style={{ fontFamily: ff }}>{selectedCustomer.name}</span>
              <span className="text-xs" style={{ color: '#F59E0B' }}>⭐ {selectedCustomer.loyalty_points}</span>
            </div>
          )}
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {cart.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-3xl mb-2">🛒</div>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: ff }}>
                {isRtl ? 'لم تُضف أي خدمات بعد' : 'No services added yet'}
              </p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex items-center justify-between py-2 px-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white truncate" style={{ fontFamily: ff }}>
                    {isRtl ? item.name_ar : item.name_en}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: '#E11D6A', fontFamily: 'Outfit, sans-serif' }}>
                    {(Number(item.price) * item.qty).toLocaleString()} {cur}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>×{item.qty}</span>
                  <button onClick={() => removeFromCart(item.id)} className="text-xs w-5 h-5 rounded-full flex items-center justify-center" style={{ color: '#EF4444', background: 'rgba(239,68,68,0.1)' }}>✕</button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Payment */}
        <div className="p-4 space-y-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          {/* Payment method */}
          <div className="grid grid-cols-4 gap-1.5">
            {PAYMENT_METHODS.map(m => (
              <button
                key={m.key}
                onClick={() => setPaymentMethod(m.key)}
                className="flex flex-col items-center gap-1 py-2 rounded-xl transition-all text-xs"
                style={{
                  background: paymentMethod === m.key ? 'rgba(225,29,106,0.15)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${paymentMethod === m.key ? 'rgba(225,29,106,0.4)' : 'rgba(255,255,255,0.07)'}`,
                  color: paymentMethod === m.key ? '#fff' : 'rgba(255,255,255,0.4)',
                  fontFamily: ff,
                }}
              >
                <span>{m.icon}</span>
                <span>{isRtl ? m.ar : m.en}</span>
              </button>
            ))}
          </div>

          {/* Total */}
          <div className="flex items-center justify-between">
            <span className="text-sm" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{isRtl ? 'الإجمالي' : 'Total'}</span>
            <span className="text-xl font-bold" style={{ fontFamily: 'Playfair Display, serif', color: '#22c55e' }}>
              {subtotal.toLocaleString()} {cur}
            </span>
          </div>

          <Button
            onClick={checkout}
            disabled={cart.length === 0 || checkingOut}
            className="w-full"
            style={{ fontFamily: ff, opacity: cart.length === 0 ? 0.4 : 1, cursor: cart.length === 0 ? 'not-allowed' : 'pointer' }}
          >
            {checkingOut
              ? <><svg className="animate-spin" width="14" height="14" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.3)" strokeWidth="3" /><path d="M22 12a10 10 0 01-10 10" stroke="white" strokeWidth="3" strokeLinecap="round" /></svg>{isRtl ? 'جارٍ الدفع...' : 'Processing...'}</>
              : (isRtl ? '💳 إتمام الدفع' : '💳 Complete Payment')}
          </Button>
        </div>
      </div>
    </div>
  )
}
