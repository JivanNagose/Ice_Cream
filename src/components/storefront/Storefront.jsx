import { useMemo, useState } from 'react'
import {
  ShoppingBag,
  Snowflake,
  Truck,
  ShieldCheck,
  Search,
  Plus,
  Minus,
  X,
  ArrowRight,
  LayoutDashboard,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  Sparkles,
  IceCreamCone,
  Download,
  Building2,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { formatINR, exportToCSV, ITEM_CATEGORIES, pluralizeUnit } from '../../utils/formatters'
import { computeDocumentTotals, resolveAutoScheme } from '../../utils/gst'

const CATEGORY_PHOTOS = {
  'Family Packs': '/images/cat-family-packs.jpg',
  'Party Tubs': '/images/cat-family-packs.jpg',
  'Cones & Cups': '/images/cat-cones-bars.jpg',
  'Bars & Sticks': '/images/cat-cones-bars.jpg',
  'Novelties & Kulfi': '/images/cat-cones-bars.jpg',
  'Bulk 5L Cans': '/images/cat-bulk-catering.jpg',
}

export default function Storefront({ onOpenAdmin }) {
  const { state, addOrder, unreadOrdersCount } = useStore()
  const { settings, items, schemes = [] } = state

  const [category, setCategory] = useState('All')
  const [brand, setBrand] = useState('All')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState({}) // itemId -> qty
  const [cartOpen, setCartOpen] = useState(false)
  const [orderDone, setOrderDone] = useState(null)

  const [orderForm, setOrderForm] = useState({
    customerName: '',
    customerType: 'Retail Shop',
    phone: '',
    gstin: '',
    state: settings.state,
    address: '',
    deliverySlot: 'Tomorrow, 7:00 AM – 10:00 AM',
    notes: '',
  })

  // Event/Catering Estimator state
  const [guests, setGuests] = useState(250)
  const [scoopsPerGuest, setScoopsPerGuest] = useState(2)

  const catalogItems = useMemo(
    () => items.filter((i) => i.showOnStorefront !== false),
    [items]
  )

  const brands = useMemo(() => {
    const s = new Set(catalogItems.map((i) => i.brand).filter(Boolean))
    return ['All', ...Array.from(s)]
  }, [catalogItems])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalogItems.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (brand !== 'All' && item.brand !== brand) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        (item.brand || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.sku || '').toLowerCase().includes(q)
      )
    })
  }, [catalogItems, category, brand, query])

  const cartLines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([itemId, qty]) => {
        const itm = items.find((i) => i.id === itemId)
        if (!itm) return null
        const auto = resolveAutoScheme(itm, qty, schemes)
        return {
          itemId: itm.id,
          name: itm.name,
          hsn: itm.hsn || '21050000',
          unit: itm.unit,
          qty,
          rate: itm.salePrice,
          schemePct: auto.schemePct,
          schemeName: auto.schemeName,
          discountPct: 0,
          gstRate: itm.gstRate,
          taxInclusive: itm.taxInclusive,
          packInfo: itm.packInfo,
          maxStock: itm.stock,
        }
      })
      .filter(Boolean)
  }, [cart, items, schemes])

  const cartTotals = useMemo(() => {
    const isInterState =
      String(orderForm.state || '').toLowerCase() !== String(settings.state || '').toLowerCase()
    return computeDocumentTotals(cartLines, { isInterState, applyRoundOff: true })
  }, [cartLines, orderForm.state, settings.state])

  const cartCount = useMemo(
    () => Object.values(cart).reduce((a, b) => a + b, 0),
    [cart]
  )

  const updateCart = (itemId, delta) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[itemId] || 0) + delta)
      if (next === 0) {
        const copy = { ...prev }
        delete copy[itemId]
        return copy
      }
      return { ...prev, [itemId]: next }
    })
  }

  const handleDownloadRateCard = () => {
    exportToCSV(
      `${settings.businessName.replace(/\s+/g, '-')}-Wholesale-Rate-Card.csv`,
      ['SKU', 'Brand', 'Product Name', 'Category', 'Pack Info', 'Unit', 'Wholesale Rate (INR)', 'GST %', 'MRP', 'Available Stock'],
      catalogItems.map((i) => [
        i.sku,
        i.brand,
        i.name,
        i.category,
        i.packInfo || '',
        i.unit,
        i.salePrice,
        i.gstRate,
        i.mrp,
        i.stock,
      ])
    )
  }

  const handleSubmitOrder = (e) => {
    e.preventDefault()
    if (!cartLines.length || !orderForm.customerName.trim() || !orderForm.phone.trim()) return
    const created = addOrder({
      source: 'Storefront',
      ...orderForm,
      lines: cartLines,
    })
    setOrderDone(created)
    setCart({})
    setOrderForm({
      customerName: '',
      customerType: 'Retail Shop',
      phone: '',
      gstin: '',
      state: settings.state,
      address: '',
      deliverySlot: 'Tomorrow, 7:00 AM – 10:00 AM',
      notes: '',
    })
  }

  // Catering 5L tub calculator (approx 55-60 scoops per 5L tub)
  const totalScoops = guests * scoopsPerGuest
  const tubsNeeded = Math.ceil(totalScoops / 55)
  const estCateringCost = tubsNeeded * 790

  return (
    <div className="min-h-screen bg-[#FFFBF5] text-slate-900">
      {/* Top Promo Bar */}
      <div className="bg-slate-900 text-amber-100 text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <Snowflake className="w-3.5 h-3.5 text-sky-300" />
            <span>{settings.promoText || `-18°C Reefer Fleet Delivery across ${settings.city} & nearby districts · Same-day GST billing`}</span>
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <a href={`tel:${settings.phone}`} className="hover:text-white inline-flex items-center gap-1">
              <Phone className="w-3 h-3" /> {settings.phone}
            </a>
            <span className="hidden sm:inline">FSSAI: {settings.fssai}</span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-[#FFFBF5]/90 backdrop-blur-md border-b border-amber-900/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-md shadow-rose-500/20 text-white">
              <IceCreamCone className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-lg sm:text-xl font-bold leading-none text-slate-900 tracking-tight">
                {settings.businessName}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-rose-600 mt-1">
                Wholesale Ice Cream Agency
              </div>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-700">
            <a href="#catalog" className="hover:text-rose-600 transition-colors">
              Catalog
            </a>
            <a href="#categories" className="hover:text-rose-600 transition-colors">
              Categories
            </a>
            <a href="#catering" className="hover:text-rose-600 transition-colors">
              Event Estimator
            </a>
            <a href="#contact" className="hover:text-rose-600 transition-colors">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setOrderDone(null)
                setCartOpen(true)
              }}
              className="relative inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-white border border-amber-900/15 text-slate-800 text-sm font-semibold shadow-sm hover:border-rose-300 hover:bg-rose-50/50 transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-rose-600" />
              <span className="hidden sm:inline">Order Cart</span>
              {cartCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="relative inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Jivan Admin</span>
              {unreadOrdersCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#FFFBF5]">
                  {unreadOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-12 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-100/80 text-rose-800 text-xs font-bold tracking-wide border border-rose-200/70">
                <Sparkles className="w-3.5 h-3.5" />
                {settings.heroBadge || 'Live Wholesale Stock · Instant GST Invoices'}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-slate-900">
                Chilled wholesale ice cream, delivered at <span className="text-rose-600 italic">-18°C</span> on time.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Supplying supermarkets, cafes, parlours, and wedding caterers with leading brands &amp; bulk 5L tubs — backed by integrated <strong className="text-slate-800">Jivan GST billing, scheme, stock &amp; ledger management</strong>.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-900 text-white text-sm font-bold shadow-lg shadow-slate-900/15 hover:bg-rose-600 transition-colors"
                >
                  Browse Wholesale Stock
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={handleDownloadRateCard}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white border border-slate-300 text-slate-800 text-sm font-bold hover:border-slate-400 hover:bg-slate-50 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Rate Card (CSV)
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-amber-900/10 max-w-lg">
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {catalogItems.length}+
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">Active SKUs in Cold Room</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 tabular-nums">5</div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">Top Ice Cream Brands</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 tabular-nums">-18°C</div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">Monitored Cold Chain</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-[2rem] overflow-hidden shadow-2xl shadow-amber-950/15 border-4 border-white bg-amber-50 aspect-[4/3]">
                <img
                  src={settings.heroImage || '/images/hero-icecream.jpg'}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = '/images/cat-family-packs.jpg'
                  }}
                  alt="Assorted wholesale ice cream tubs, cones and scoops"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/60 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                  <div className="bg-white/95 backdrop-blur rounded-xl px-3.5 py-2 shadow-lg">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                      B2B Dispatch Guarantee
                    </div>
                    <div className="text-xs font-bold text-slate-900">
                      Morning Slot · 7:00 AM – 10:00 AM
                    </div>
                  </div>
                  <div className="bg-emerald-600 text-white rounded-xl px-3 py-2 text-center shadow-lg">
                    <div className="text-[10px] uppercase tracking-wider opacity-90">GST Ready</div>
                    <div className="text-xs font-extrabold">HSN 2105</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="border-y border-amber-900/10 bg-white/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Snowflake,
              title: 'Zero-Melt Cold Chain',
              desc: 'Multi-chamber deep freeze storage at -22°C and insulated reefer vans.',
              color: 'text-sky-600 bg-sky-50',
            },
            {
              icon: ShieldCheck,
              title: '100% GST Tax Invoices',
              desc: 'HSN-compliant CGST/SGST/IGST invoices with UPI QR & digital ledgers.',
              color: 'text-emerald-600 bg-emerald-50',
            },
            {
              icon: Truck,
              title: 'Retail & Event Dispatch',
              desc: 'Daily crates for kirana/supermarkets and 5L scoop tubs for weddings.',
              color: 'text-rose-600 bg-rose-50',
            },
            {
              icon: Building2,
              title: 'Direct Jivan ERP Sync',
              desc: 'Every online order lands straight in your Jivan billing panel for 1-click invoicing.',
              color: 'text-indigo-600 bg-indigo-50',
            },
          ].map((f) => {
            const Icon = f.icon
            return (
              <div key={f.title} className="flex items-start gap-3.5">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${f.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-sm text-slate-900">{f.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Featured Categories */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-18">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-rose-600">
              Cold Room Lineup
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 mt-1">
              Shop by pack format
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            Stock synced live from our cold storage inventory. Prices shown are wholesale dealer rates exclusive of GST unless noted.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(settings.categoryCards || [
            {
              title: 'Family Packs & Party Tubs',
              desc: '700ml, 1L & 1.25L tubs built for supermarkets, kiranas & dessert delivery.',
              image: '/images/cat-family-packs.jpg',
              filter: 'Family Packs',
            },
            {
              title: 'Cones, Bars & Matka Kulfi',
              desc: 'High-velocity impulse stock for parlours, bakeries, schools & kiosks.',
              image: '/images/cat-cones-bars.jpg',
              filter: 'Cones & Cups',
            },
            {
              title: 'Bulk 5L Catering Cans',
              desc: 'Commercial scoop tubs (~55–60 scoops each) for weddings & banquets.',
              image: '/images/cat-bulk-catering.jpg',
              filter: 'Bulk 5L Cans',
            },
          ]).map((c) => (
            <button
              key={c.title}
              type="button"
              onClick={() => {
                setCategory(c.filter)
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="group text-left rounded-3xl overflow-hidden bg-white border border-amber-900/10 shadow-sm hover:shadow-xl transition-all"
            >
              <div className="aspect-[4/3] overflow-hidden bg-amber-50">
                <img
                  src={c.image || c.img}
                  alt={c.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-5">
                <h3 className="font-display text-xl font-semibold text-slate-900 group-hover:text-rose-600 transition-colors">
                  {c.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{c.desc}</p>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 mt-4 group-hover:gap-2.5 transition-all">
                  Filter this line <ArrowRight className="w-3.5 h-3.5 text-rose-600" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Live Wholesale Catalog */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white rounded-[2rem] border border-amber-900/10 shadow-sm p-5 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                Live Inventory Sync
              </div>
              <h2 className="font-display text-3xl font-semibold text-slate-900 mt-1">
                Wholesale Product Catalog
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[260px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search flavour, brand or SKU..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400"
                />
              </div>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Brands' : b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap gap-2 pb-6 border-b border-slate-100">
            {['All', ...ITEM_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  category === cat
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-amber-50/80 text-slate-700 hover:bg-rose-100/70 hover:text-rose-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid */}
          {filteredItems.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              No ice cream items matched your filter. Try clearing the search or selecting &quot;All&quot;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pt-6">
              {filteredItems.map((item) => {
                const qty = cart[item.id] || 0
                const out = Number(item.stock || 0) <= 0
                const low = !out && Number(item.stock || 0) <= Number(item.minStock || 5)
                return (
                  <div
                    key={item.id}
                    className="group flex flex-col rounded-2xl border border-slate-200/90 bg-[#FFFDF9] hover:border-rose-300 hover:shadow-lg transition-all overflow-hidden"
                  >
                    <div className="relative h-40 overflow-hidden bg-amber-50">
                      <img
                        src={
                          item.imageUrl ||
                          settings.categoryImages?.[item.category] ||
                          CATEGORY_PHOTOS[item.category] ||
                          '/images/cat-family-packs.jpg'
                        }
                        onError={(e) => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = '/images/cat-family-packs.jpg'
                        }}
                        alt={item.name}
                        className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                      <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[10px] font-bold text-slate-800 shadow-sm">
                        {item.brand}
                      </div>
                      <div
                        className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm ${
                          out
                            ? 'bg-rose-600 text-white'
                            : low
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {out ? 'Out of Stock' : low ? `Low · ${item.stock} left` : `${item.stock} ${pluralizeUnit(item.unit, item.stock)}`}
                      </div>
                      <div className="absolute bottom-2 left-2.5 text-[11px] font-semibold text-white">
                        {item.packInfo || item.unit}
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          {item.category} · HSN {item.hsn}
                        </div>
                        {(() => {
                          const sch = resolveAutoScheme(
                            item,
                            Math.max(1, qty || 1),
                            schemes.filter((s) => s.showOnStorefront !== false)
                          )
                          if (sch.schemePct <= 0) return null
                          return (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold shrink-0">
                              {sch.schemePct}% Scheme
                            </span>
                          )
                        })()}
                      </div>
                      <h3 className="font-sans font-bold text-sm text-slate-900 mt-1 leading-snug">
                        {item.name}
                      </h3>
                      {item.description && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                      )}

                      <div className="mt-auto pt-4 flex items-end justify-between gap-2">
                        <div>
                          <div className="text-lg font-extrabold text-slate-900 tabular-nums leading-none">
                            {formatINR(item.salePrice, 0)}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                            per {item.unit} · +{item.gstRate}% GST
                            {item.mrp > item.salePrice && (
                              <span className="ml-1.5 line-through text-slate-400">
                                MRP {formatINR(item.mrp, 0)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        {qty === 0 ? (
                          <button
                            type="button"
                            disabled={out}
                            onClick={() => updateCart(item.id, 1)}
                            className={`w-full py-2.5 rounded-xl text-xs font-bold transition-colors ${
                              out
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'bg-slate-900 text-white hover:bg-rose-600'
                            }`}
                          >
                            {out ? 'Restocking Soon' : 'Add to Order'}
                          </button>
                        ) : (
                          <div className="flex items-center justify-between rounded-xl bg-rose-50 border border-rose-200 p-1">
                            <button
                              type="button"
                              onClick={() => updateCart(item.id, -1)}
                              className="w-8 h-8 rounded-lg bg-white text-rose-700 flex items-center justify-center shadow-sm hover:bg-rose-100"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="text-sm font-extrabold text-rose-900 tabular-nums">
                              {qty} {pluralizeUnit(item.unit, qty)}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCart(item.id, 1)}
                              className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shadow-sm hover:bg-rose-700"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Wedding & Event Catering Estimator */}
      <section id="catering" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="rounded-[2rem] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-7 sm:p-12 shadow-xl overflow-hidden relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 text-xs font-bold uppercase tracking-wider">
                Weddings &amp; Events Calculator
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
                Estimate bulk 5L tubs for your next gathering
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Each commercial 5L catering tub serves roughly 55 generous scoops. Slide the guest count below to plan your dessert bar and reserve insulated dry-ice boxes.
              </p>

              <div className="space-y-4 pt-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-300">Expected Guests</span>
                    <span className="text-amber-300 text-sm font-bold tabular-nums">{guests} guests</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={2000}
                    step={25}
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-300">Average Scoops per Guest</span>
                    <span className="text-amber-300 text-sm font-bold tabular-nums">
                      {scoopsPerGuest} scoop{scoopsPerGuest > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setScoopsPerGuest(n)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                          scoopsPerGuest === n
                            ? 'bg-amber-400 text-slate-950 border-amber-400'
                            : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                        }`}
                      >
                        {n} Scoop{n > 1 ? 's' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white/10 backdrop-blur border border-white/15 rounded-3xl p-6 sm:p-8 grid grid-cols-2 gap-5">
                <div className="bg-white/10 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">Total Scoops</div>
                  <div className="text-3xl font-extrabold mt-1 tabular-nums">{totalScoops.toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-amber-400/20 border border-amber-300/30 rounded-2xl p-4">
                  <div className="text-xs text-amber-200">5L Bulk Tubs Needed</div>
                  <div className="text-3xl font-extrabold text-amber-300 mt-1 tabular-nums">{tubsNeeded} tubs</div>
                </div>
                <div className="col-span-2 bg-white/10 rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-300">Estimated Wholesale Cost (excl. GST)</div>
                    <div className="text-2xl sm:text-3xl font-extrabold mt-0.5 tabular-nums">
                      {formatINR(estCateringCost, 0)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const bulkItem = items.find((i) => i.category === 'Bulk 5L Cans')
                      if (bulkItem) {
                        setCart((prev) => ({ ...prev, [bulkItem.id]: tubsNeeded }))
                        setOrderDone(null)
                        setCartOpen(true)
                      }
                    }}
                    className="px-4 py-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 transition-colors whitespace-nowrap"
                  >
                    Add {tubsNeeded} Tubs
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer id="contact" className="bg-slate-950 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-500 flex items-center justify-center text-white">
                <IceCreamCone className="w-5 h-5" />
              </div>
              <span className="font-display text-xl font-bold text-white">{settings.businessName}</span>
            </div>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">{settings.tagline}</p>
            <div className="text-xs text-slate-400 space-y-1 pt-2">
              <div>GSTIN: <span className="text-slate-200 font-semibold">{settings.gstin}</span></div>
              <div>FSSAI: <span className="text-slate-200 font-semibold">{settings.fssai}</span></div>
              <div>UPI ID: <span className="text-amber-300 font-semibold">{settings.upiId}</span></div>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <h4 className="font-sans font-bold text-white uppercase text-xs tracking-wider mb-3">
              Cold Storage &amp; Dispatch
            </h4>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>
                {settings.address}, {settings.city}, {settings.state} - {settings.pincode}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{settings.phone} · {settings.email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Mon – Sun · 6:30 AM – 9:30 PM (Peak Season 24×7 Dispatch)</span>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="font-sans font-bold text-white uppercase text-xs tracking-wider">
              Agency Management
            </h4>
            <p className="text-xs text-slate-400">
              Manage GST invoices, party ledgers, cold room stock, payments, expenses &amp; reports.
            </p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" /> Open Jivan Admin Panel
            </button>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 px-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {settings.businessName}. Powered by integrated Jivan GST Billing &amp; Inventory.
        </div>
      </footer>

      {/* Cart & Wholesale Order Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false)
          }}
        >
          <div className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/60">
              <div>
                <h3 className="font-sans font-bold text-lg text-slate-900">Wholesale Order Cart</h3>
                <p className="text-xs text-slate-500">
                  Orders sync directly to Jivan Admin for instant GST invoicing
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {orderDone ? (
                <div className="py-10 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h4 className="font-display text-2xl font-semibold text-slate-900">
                    Order Request Received!
                  </h4>
                  <p className="text-sm text-slate-600 max-w-xs mx-auto">
                    Order <strong className="text-slate-900">{orderDone.number}</strong> for{' '}
                    <strong>{formatINR(orderDone.grandTotal)}</strong> has been added to your{' '}
                    <strong>Jivan Admin → Sale Orders</strong> queue.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false)
                        onOpenAdmin()
                      }}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
                    >
                      Convert to GST Invoice in Jivan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderDone(null)
                        setCartOpen(false)
                      }}
                      className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-bold hover:bg-slate-200"
                    >
                      Continue Browsing
                    </button>
                  </div>
                </div>
              ) : cartLines.length === 0 ? (
                <div className="py-16 text-center space-y-3 text-slate-500">
                  <ShoppingBag className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="text-sm font-medium">Your wholesale order cart is empty.</p>
                  <p className="text-xs">Add boxes, crates or 5L catering cans from the catalog.</p>
                </div>
              ) : (
                <form id="storefront-order-form" onSubmit={handleSubmitOrder} className="space-y-5">
                  <div className="space-y-2.5">
                    {cartTotals.lines.map((l) => (
                      <div
                        key={l.itemId}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-slate-900 truncate">{l.name}</div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {formatINR(l.rate, 0)}/{l.unit} · +{l.gstRate}% GST
                          </div>
                          {(l.schemePct > 0 || l.discountPct > 0) && (
                            <div className="flex flex-wrap gap-1.5 mt-1 text-[10px] font-bold tabular-nums">
                              {l.schemePct > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                  Scheme {l.schemePct}% (-{formatINR(l.schemeAmount, 0)})
                                </span>
                              )}
                              {l.discountPct > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                  Disc {l.discountPct}% (-{formatINR(l.discountAmount, 0)})
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCart(l.itemId, -1)}
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums">{l.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCart(l.itemId, 1)}
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary */}
                  <div className="rounded-xl bg-amber-50/80 border border-amber-200/70 p-3.5 text-xs space-y-1.5 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Gross ({cartTotals.totalQty} units)</span>
                      <span className="font-semibold">{formatINR(cartTotals.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-amber-800 font-semibold">
                      <span>Scheme Deducted (Pre-GST)</span>
                      <span>-{formatINR(cartTotals.totalScheme)}</span>
                    </div>
                    {cartTotals.totalDiscount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Discount</span>
                        <span>-{formatINR(cartTotals.totalDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 border-t border-amber-200/70">
                      <span className="text-slate-700 font-bold">Taxable Subtotal</span>
                      <span className="font-bold">{formatINR(cartTotals.taxableTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Estimated GST ({cartTotals.isInterState ? 'IGST' : 'CGST+SGST'})
                      </span>
                      <span className="font-semibold">{formatINR(cartTotals.taxTotal)}</span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-amber-200 text-sm font-extrabold text-slate-900">
                      <span>Estimated Total</span>
                      <span>{formatINR(cartTotals.grandTotal)}</span>
                    </div>
                  </div>

                  {/* Customer Details */}
                  <div className="space-y-3 pt-1">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Shop / Event Details
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        type="text"
                        placeholder="Shop / Business Name *"
                        value={orderForm.customerName}
                        onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                        className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                      />
                      <input
                        required
                        type="tel"
                        placeholder="Phone / WhatsApp *"
                        value={orderForm.phone}
                        onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })}
                        className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                      />
                      <select
                        value={orderForm.customerType}
                        onChange={(e) => setOrderForm({ ...orderForm, customerType: e.target.value })}
                        className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        <option>Retail Shop</option>
                        <option>Supermarket</option>
                        <option>Cafe / Parlour</option>
                        <option>Caterer / Event</option>
                      </select>
                      <input
                        type="text"
                        placeholder="GSTIN (Optional)"
                        value={orderForm.gstin}
                        onChange={(e) => setOrderForm({ ...orderForm, gstin: e.target.value.toUpperCase() })}
                        className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm uppercase"
                      />
                    </div>
                    <select
                      value={orderForm.deliverySlot}
                      onChange={(e) => setOrderForm({ ...orderForm, deliverySlot: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option>Tomorrow, 7:00 AM – 10:00 AM</option>
                      <option>Tomorrow, 2:00 PM – 5:00 PM</option>
                      <option>Same-day Urgent Dispatch</option>
                      <option>Weekend Event Slot</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Delivery Address"
                      value={orderForm.address}
                      onChange={(e) => setOrderForm({ ...orderForm, address: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <textarea
                      rows={2}
                      placeholder="Dry ice / unloading instructions..."
                      value={orderForm.notes}
                      onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm resize-none"
                    />
                  </div>
                </form>
              )}
            </div>

            {cartLines.length > 0 && !orderDone && (
              <div className="p-4 border-t border-slate-200 bg-slate-50">
                <button
                  type="submit"
                  form="storefront-order-form"
                  className="w-full py-3 rounded-xl bg-rose-600 text-white text-sm font-bold hover:bg-rose-700 shadow-lg shadow-rose-600/20 transition-colors"
                >
                  Place Wholesale Order · {formatINR(cartTotals.grandTotal)}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
