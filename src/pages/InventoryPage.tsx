import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang } from '../lib/supabase'
import Icon from '../components/Icon'
import { Input, Button } from '../components/ui'

interface Props { lang: Lang }

interface InventoryItem {
  id: string
  name_ar: string
  name_en: string
  category_ar: string
  category_en: string
  unit_ar: string
  unit_en: string
  quantity: number
  min_quantity: number
  cost_price: number
  sell_price: number
  active: boolean
  created_at: string
}

const UNIT_OPTIONS_AR = ['قطعة', 'زجاجة', 'عبوة', 'كغ', 'لتر', 'مل', 'علبة']
const UNIT_OPTIONS_EN = ['Unit', 'Bottle', 'Pack', 'kg', 'Liter', 'ml', 'Box']

const CAT_AR = ['عناية بالشعر', 'عناية بالبشرة', 'مستلزمات النظافة', 'أدوات التجميل', 'منتجات الصبغة', 'أخرى']
const CAT_EN = ['Hair Care', 'Skin Care', 'Hygiene', 'Beauty Tools', 'Color Products', 'Other']

function StockBadge({ qty, min, lang }: { qty: number; min: number; lang: Lang }) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  if (qty === 0) return (
    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)', fontFamily: ff }}>
      <Icon name="x" size={10} color="#EF4444" />
      {isRtl ? 'نفد المخزون' : 'Out of Stock'}
    </span>
  )
  if (qty <= min) return (
    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(245,158,11,0.1)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.2)', fontFamily: ff }}>
      <Icon name="warning" size={10} color="#F59E0B" />
      {isRtl ? 'مخزون منخفض' : 'Low Stock'}
    </span>
  )
  return (
    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)', fontFamily: ff }}>
      <Icon name="check" size={10} color="#22c55e" />
      {isRtl ? 'متوفر' : 'In Stock'}
    </span>
  )
}

interface AddModalProps { onClose: () => void; lang: Lang; onSaved: () => void; item?: InventoryItem }

function AddModal({ onClose, lang, onSaved, item }: AddModalProps) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name_ar: item?.name_ar ?? '',
    name_en: item?.name_en ?? '',
    category_ar: item?.category_ar ?? 'عناية بالشعر',
    unit_ar: item?.unit_ar ?? 'قطعة',
    quantity: item?.quantity?.toString() ?? '0',
    min_quantity: item?.min_quantity?.toString() ?? '5',
    cost_price: item?.cost_price?.toString() ?? '',
    sell_price: item?.sell_price?.toString() ?? '',
  })

  async function save() {
    if (!form.name_ar && !form.name_en) return
    setSaving(true)
    const catIdx = CAT_AR.indexOf(form.category_ar)
    const unitIdx = UNIT_OPTIONS_AR.indexOf(form.unit_ar)
    const payload = {
      name_ar: form.name_ar || form.name_en,
      name_en: form.name_en || form.name_ar,
      category_ar: form.category_ar,
      category_en: catIdx >= 0 ? CAT_EN[catIdx] : form.category_ar,
      unit_ar: form.unit_ar,
      unit_en: unitIdx >= 0 ? UNIT_OPTIONS_EN[unitIdx] : form.unit_ar,
      quantity: parseFloat(form.quantity) || 0,
      min_quantity: parseFloat(form.min_quantity) || 5,
      cost_price: parseFloat(form.cost_price) || 0,
      sell_price: parseFloat(form.sell_price) || 0,
      active: true,
    }
    if (item) {
      await supabase.from('inventory').update(payload).eq('id', item.id)
    } else {
      await supabase.from('inventory').insert(payload)
    }
    setSaving(false)
    onSaved()
    onClose()
  }

  const lbl = (t: string) => <label className="block mb-1.5 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{t}</label>
  const inp = (props: React.InputHTMLAttributes<HTMLInputElement> & { field: keyof typeof form }) => {
    const { field, className, ...rest } = props
    return <Input {...rest} value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} className={`${className ?? ''}`} style={{ fontFamily: isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif', ...(rest.style ?? {}) }} />
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)' }}>
      <div className="w-full max-w-md rounded-2xl p-6 overflow-y-auto max-h-[90vh]" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.1)' }} dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-white font-semibold" style={{ fontFamily: 'Playfair Display, serif', fontSize: 18 }}>
            {item ? (isRtl ? 'تعديل المنتج' : 'Edit Product') : (isRtl ? 'إضافة منتج للمخزون' : 'Add Inventory Product')}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} className="p-1" style={{ color: 'rgba(255,255,255,0.4)' }}><Icon name="x" size={18} /></Button>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>{lbl(isRtl ? 'الاسم بالعربية *' : 'Name (Arabic) *')}{inp({ field: 'name_ar', placeholder: 'شامبو ترطيب' })}</div>
            <div>{lbl(isRtl ? 'الاسم بالإنجليزية' : 'Name (English)')}{inp({ field: 'name_en', placeholder: 'Moisturizing Shampoo', dir: 'ltr' })}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              {lbl(isRtl ? 'الفئة' : 'Category')}
              <select className="input-field w-full rounded-xl px-4 py-2.5 text-white text-sm" value={form.category_ar} onChange={e => setForm(f => ({ ...f, category_ar: e.target.value }))} style={{ fontFamily: ff }}>
                {CAT_AR.map((c, i) => <option key={c} value={c}>{isRtl ? c : CAT_EN[i]}</option>)}
              </select>
            </div>
            <div>
              {lbl(isRtl ? 'وحدة القياس' : 'Unit')}
              <select className="input-field w-full rounded-xl px-4 py-2.5 text-white text-sm" value={form.unit_ar} onChange={e => setForm(f => ({ ...f, unit_ar: e.target.value }))} style={{ fontFamily: ff }}>
                {UNIT_OPTIONS_AR.map((u, i) => <option key={u} value={u}>{isRtl ? u : UNIT_OPTIONS_EN[i]}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>{lbl(isRtl ? 'الكمية الحالية' : 'Current Qty')}{inp({ field: 'quantity', type: 'number', min: '0', dir: 'ltr', style: { fontFamily: 'Outfit, sans-serif' } })}</div>
            <div>{lbl(isRtl ? 'حد التنبيه (أدنى)' : 'Low Stock Alert')}{inp({ field: 'min_quantity', type: 'number', min: '0', dir: 'ltr', style: { fontFamily: 'Outfit, sans-serif' } })}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>{lbl(isRtl ? `سعر التكلفة (${cur})` : `Cost Price (${cur})`)}{inp({ field: 'cost_price', type: 'number', placeholder: '0.00', dir: 'ltr', style: { fontFamily: 'Outfit, sans-serif' } })}</div>
            <div>{lbl(isRtl ? `سعر البيع (${cur})` : `Sell Price (${cur})`)}{inp({ field: 'sell_price', type: 'number', placeholder: '0.00', dir: 'ltr', style: { fontFamily: 'Outfit, sans-serif' } })}</div>
          </div>
          <Button variant="primary" size="lg" onClick={save} disabled={saving} className="w-full" style={{ fontFamily: ff }}>
            {saving ? <><svg className="animate-spin" width="14" height="14" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.3)" strokeWidth="3" /><path d="M22 12a10 10 0 01-10 10" stroke="white" strokeWidth="3" strokeLinecap="round" /></svg>{isRtl ? 'جارٍ الحفظ...' : 'Saving...'}</> : (isRtl ? 'حفظ المنتج' : 'Save Product')}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function InventoryPage({ lang }: Props) {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [editItem, setEditItem] = useState<InventoryItem | undefined>()
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [adjustId, setAdjustId] = useState<string | null>(null)
  const [adjustQty, setAdjustQty] = useState('')
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  async function load() {
    const { data } = await supabase.from('inventory').select('*').order('created_at', { ascending: false })
    setItems(data ?? [])
    setLoading(false)
  }

  async function adjustStock(id: string, delta: number) {
    const item = items.find(i => i.id === id)
    if (!item) return
    const newQty = Math.max(0, item.quantity + delta)
    await supabase.from('inventory').update({ quantity: newQty }).eq('id', id)
    setItems(prev => prev.map(i => i.id === id ? { ...i, quantity: newQty } : i))
  }

  async function saveAdjust(id: string) {
    const qty = parseFloat(adjustQty)
    if (isNaN(qty)) return
    await supabase.from('inventory').update({ quantity: qty }).eq('id', id)
    setItems(prev => prev.map(i => i.id === id ? { ...i, quantity: qty } : i))
    setAdjustId(null)
    setAdjustQty('')
  }

  async function deleteItem(id: string) {
    await supabase.from('inventory').delete().eq('id', id)
    setItems(prev => prev.filter(i => i.id !== id))
  }

  useEffect(() => { load() }, [])

  const categories = ['all', ...new Set(items.map(i => isRtl ? i.category_ar : i.category_en))]
  const lowStockItems = items.filter(i => i.quantity <= i.min_quantity)

  const filtered = items.filter(i => {
    const matchSearch = (isRtl ? i.name_ar : i.name_en).toLowerCase().includes(search.toLowerCase())
    const cat = isRtl ? i.category_ar : i.category_en
    const matchCat = catFilter === 'all' || cat === catFilter
    return matchSearch && matchCat
  })

  const totalValue = items.reduce((a, b) => a + b.quantity * b.cost_price, 0)
  const totalSellValue = items.reduce((a, b) => a + b.quantity * b.sell_price, 0)

  return (
    <div className="p-6 space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      {(showAdd || editItem) && (
        <AddModal onClose={() => { setShowAdd(false); setEditItem(undefined) }} lang={lang} onSaved={load} item={editItem} />
      )}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-bold text-xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'إدارة المخزون' : 'Inventory Management'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
            {items.length} {isRtl ? 'منتج مسجل' : 'products'}{lowStockItems.length > 0 && ` · `}
            {lowStockItems.length > 0 && <span style={{ color: '#F59E0B' }}>{lowStockItems.length} {isRtl ? 'مخزون منخفض' : 'low stock'}</span>}
          </p>
        </div>
        <Button variant="primary" size="md" onClick={() => setShowAdd(true)} className="px-5 flex items-center gap-2" style={{ fontFamily: ff }}>
          <Icon name="plus" size={16} color="white" />
          {isRtl ? 'إضافة منتج' : 'Add Product'}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: isRtl ? 'إجمالي المنتجات' : 'Total Products', value: items.length.toString(), icon: 'inventory', color: '#60A5FA' },
          { label: isRtl ? 'مخزون منخفض' : 'Low Stock', value: lowStockItems.length.toString(), icon: 'warning', color: '#F59E0B' },
          { label: isRtl ? `قيمة التكلفة (${cur})` : `Cost Value (${cur})`, value: totalValue.toLocaleString(), icon: 'money', color: '#22c55e' },
          { label: isRtl ? `قيمة البيع (${cur})` : `Sell Value (${cur})`, value: totalSellValue.toLocaleString(), icon: 'trending', color: '#E11D6A' },
        ].map(({ label, value, icon, color }) => (
          <div key={label} className="rounded-2xl p-4" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="flex items-center justify-between mb-2">
              <Icon name={icon} size={18} color={color} />
            </div>
            <div className="text-xl font-bold mb-1" style={{ fontFamily: 'Playfair Display, serif', color }}>{value}</div>
            <div className="text-xs" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Low stock alert */}
      {lowStockItems.length > 0 && (
        <div className="rounded-2xl p-4" style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
          <div className="flex items-center gap-2 mb-2">
            <Icon name="warning" size={16} color="#F59E0B" />
            <span className="text-sm font-semibold" style={{ color: '#F59E0B', fontFamily: ff }}>
              {isRtl ? `تنبيه: ${lowStockItems.length} منتجات تحتاج إعادة تخزين` : `Alert: ${lowStockItems.length} products need restocking`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStockItems.slice(0, 6).map(i => (
              <span key={i.id} className="text-xs px-2 py-0.5 rounded-lg" style={{ background: 'rgba(245,158,11,0.1)', color: '#F59E0B', fontFamily: ff }}>
                {isRtl ? i.name_ar : i.name_en} ({i.quantity})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Icon name="search" size={15} color="rgba(255,255,255,0.3)" className="absolute top-1/2 -translate-y-1/2" style={{ [isRtl ? 'right' : 'left']: 12 } as any} />
          <Input className="py-2.5" style={{ [isRtl ? 'paddingRight' : 'paddingLeft']: 36, [isRtl ? 'paddingLeft' : 'paddingRight']: 14, fontFamily: ff }} placeholder={isRtl ? 'بحث عن منتج...' : 'Search product...'} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <button key={cat} onClick={() => setCatFilter(cat)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{ background: catFilter === cat ? '#E11D6A' : 'rgba(255,255,255,0.05)', color: catFilter === cat ? '#fff' : 'rgba(255,255,255,0.45)', fontFamily: ff }}>
              {cat === 'all' ? (isRtl ? 'الكل' : 'All') : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: '#E11D6A', borderTopColor: 'transparent' }} /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Icon name="inventory" size={48} color="rgba(255,255,255,0.12)" className="mx-auto mb-3" />
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>{isRtl ? 'لا توجد منتجات' : 'No products found'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  {[
                    isRtl ? 'المنتج' : 'Product',
                    isRtl ? 'الفئة' : 'Category',
                    isRtl ? 'الكمية' : 'Qty',
                    isRtl ? 'الحالة' : 'Status',
                    isRtl ? `التكلفة (${cur})` : `Cost (${cur})`,
                    isRtl ? `البيع (${cur})` : `Sell (${cur})`,
                    isRtl ? 'الإجراءات' : 'Actions',
                  ].map(h => <th key={h} className="px-4 py-3 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.35)', textAlign: isRtl ? 'right' : 'left', fontFamily: ff }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white text-sm" style={{ fontFamily: ff }}>{isRtl ? item.name_ar : item.name_en}</div>
                      <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>{isRtl ? item.unit_ar : item.unit_en}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>
                        {isRtl ? item.category_ar : item.category_en}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {adjustId === item.id ? (
                        <div className="flex items-center gap-2">
                          <input type="number" className="input-field w-20 rounded-lg px-2 py-1 text-white text-sm" value={adjustQty} onChange={e => setAdjustQty(e.target.value)} dir="ltr" style={{ fontFamily: 'Outfit, sans-serif' }} autoFocus />
                          <button onClick={() => saveAdjust(item.id)} className="p-1 rounded" style={{ color: '#22c55e' }}><Icon name="check" size={14} color="#22c55e" /></button>
                          <button onClick={() => setAdjustId(null)} className="p-1 rounded" style={{ color: '#EF4444' }}><Icon name="x" size={14} color="#EF4444" /></button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button onClick={() => adjustStock(item.id, -1)} className="w-6 h-6 rounded-lg flex items-center justify-center text-sm font-bold transition-all" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}>−</button>
                          <button onClick={() => { setAdjustId(item.id); setAdjustQty(item.quantity.toString()) }}
                            className="font-bold text-sm min-w-8 text-center" style={{ color: item.quantity === 0 ? '#EF4444' : item.quantity <= item.min_quantity ? '#F59E0B' : '#fff', fontFamily: 'Outfit, sans-serif' }}>
                            {item.quantity}
                          </button>
                          <button onClick={() => adjustStock(item.id, 1)} className="w-6 h-6 rounded-lg flex items-center justify-center text-sm font-bold transition-all" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}>+</button>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3"><StockBadge qty={item.quantity} min={item.min_quantity} lang={lang} /></td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.6)', fontFamily: 'Outfit, sans-serif', fontSize: 13 }}>{item.cost_price > 0 ? `${item.cost_price} ${cur}` : '—'}</td>
                    <td className="px-4 py-3" style={{ color: '#E11D6A', fontFamily: 'Outfit, sans-serif', fontSize: 13, fontWeight: 600 }}>{item.sell_price > 0 ? `${item.sell_price} ${cur}` : '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setEditItem(item)} className="p-1.5 rounded-lg transition-all" style={{ color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.05)' }} onMouseEnter={e => (e.currentTarget.style.color = '#fff')} onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}>
                          <Icon name="edit" size={14} />
                        </button>
                        <button onClick={() => deleteItem(item.id)} className="p-1.5 rounded-lg transition-all" style={{ color: 'rgba(239,68,68,0.5)', background: 'rgba(239,68,68,0.06)' }} onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')} onMouseLeave={e => (e.currentTarget.style.color = 'rgba(239,68,68,0.5)')}>
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
