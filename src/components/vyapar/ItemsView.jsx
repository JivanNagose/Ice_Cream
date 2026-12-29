import { useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  SlidersHorizontal,
  Download,
  Snowflake,
  AlertTriangle,
  History,
  Globe,
} from 'lucide-react'
import Modal from '../shared/Modal'
import { useStore } from '../../context/StoreContext'
import { resolveAutoScheme } from '../../utils/gst'
import {
  exportToCSV,
  fileToCompressedDataUrl,
  formatDate,
  formatINR,
  GST_RATES,
  isExpiringSoon,
  ITEM_CATEGORIES,
  todayISO,
  UNITS,
} from '../../utils/formatters'

export default function ItemsView() {
  const { state, upsertItem, deleteItem, adjustStock } = useStore()
  const { items, stockLogs, schemes = [] } = state

  const [tab, setTab] = useState('catalog') // catalog | low | expiry | logs
  const [query, setQuery] = useState('')
  const [catFilter, setCatFilter] = useState('All')

  const [itemModal, setItemModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    sku: '',
    name: '',
    brand: 'Amul',
    category: 'Family Packs',
    hsn: '21050000',
    unit: 'Box',
    packInfo: '',
    batchNo: '',
    expiryDate: '',
    freezerLoc: 'Chamber A · Rack 1',
    purchasePrice: 0,
    salePrice: 0,
    mrp: 0,
    gstRate: 18,
    defaultSchemePct: 0,
    taxInclusive: false,
    stock: 0,
    minStock: 10,
    showOnStorefront: true,
    imageUrl: '',
    description: '',
  })

  const [adjModal, setAdjModal] = useState(false)
  const [adjTarget, setAdjTarget] = useState(null)
  const [adjForm, setAdjForm] = useState({
    type: 'add',
    qty: 1,
    reason: 'New batch received',
    date: todayISO(),
  })

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((i) => {
      if (tab === 'low' && Number(i.stock) > Number(i.minStock || 5)) return false
      if (tab === 'expiry' && !(i.expiryDate && isExpiringSoon(i.expiryDate, 45))) return false
      if (catFilter !== 'All' && i.category !== catFilter) return false
      if (!q) return true
      return (
        i.name.toLowerCase().includes(q) ||
        (i.sku || '').toLowerCase().includes(q) ||
        (i.brand || '').toLowerCase().includes(q) ||
        (i.batchNo || '').toLowerCase().includes(q)
      )
    })
  }, [items, tab, catFilter, query])

  const totalStockValue = items.reduce(
    (s, i) => s + Number(i.stock || 0) * Number(i.purchasePrice || 0),
    0
  )
  const totalSalePotential = items.reduce(
    (s, i) => s + Number(i.stock || 0) * Number(i.salePrice || 0),
    0
  )
  const lowCount = items.filter((i) => Number(i.stock) <= Number(i.minStock || 5)).length
  const expCount = items.filter((i) => i.expiryDate && isExpiringSoon(i.expiryDate, 45)).length

  const openAdd = () => {
    setEditing(null)
    setForm({
      sku: `FL-${String(items.length + 1).padStart(3, '0')}`,
      name: '',
      brand: 'Amul',
      category: 'Family Packs',
      hsn: '21050000',
      unit: 'Box',
      packInfo: '',
      batchNo: '',
      expiryDate: '',
      freezerLoc: 'Chamber A · Rack 1',
      purchasePrice: 500,
      salePrice: 620,
      mrp: 750,
      gstRate: 18,
      defaultSchemePct: 0,
      taxInclusive: false,
      stock: 10,
      minStock: 8,
      showOnStorefront: true,
      imageUrl: '',
      description: '',
    })
    setItemModal(true)
  }

  const openEdit = (item) => {
    setEditing(item)
    setForm({ ...item })
    setItemModal(true)
  }

  const openAdjust = (item) => {
    setAdjTarget(item)
    setAdjForm({ type: 'add', qty: 1, reason: 'Manual Stock In', date: todayISO() })
    setAdjModal(true)
  }

  const handleSaveItem = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    upsertItem({
      ...form,
      id: editing?.id,
      purchasePrice: Number(form.purchasePrice || 0),
      salePrice: Number(form.salePrice || 0),
      mrp: Number(form.mrp || 0),
      gstRate: Number(form.gstRate || 0),
      defaultSchemePct: Number(form.defaultSchemePct || 0),
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 0),
    })
    setItemModal(false)
  }

  const handleSaveAdj = (e) => {
    e.preventDefault()
    if (!adjTarget) return
    adjustStock({ itemId: adjTarget.id, ...adjForm })
    setAdjModal(false)
  }

  const handleExport = () => {
    exportToCSV(
      'ice-cream-inventory.csv',
      ['SKU', 'Name', 'Brand', 'Category', 'HSN', 'Batch', 'Expiry', 'Freezer', 'Stock', 'Unit', 'Purchase Price', 'Sale Price', 'MRP', 'GST %'],
      items.map((i) => [
        i.sku,
        i.name,
        i.brand,
        i.category,
        i.hsn,
        i.batchNo,
        i.expiryDate,
        i.freezerLoc,
        i.stock,
        i.unit,
        i.purchasePrice,
        i.salePrice,
        i.mrp,
        i.gstRate,
      ])
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Cold Room Inventory &amp; Items
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track ice cream batches, expiry dates, freezer chambers, HSN GST rates &amp; live storefront sync
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export Stock CSV
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Ice Cream SKU
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-[11px] font-bold uppercase text-slate-500">Total Stock Value (Cost)</div>
          <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {formatINR(totalStockValue, 0)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-[11px] font-bold uppercase text-slate-500">Sale Value Potential</div>
          <div className="text-xl font-extrabold text-indigo-700 tabular-nums mt-1">
            {formatINR(totalSalePotential, 0)}
          </div>
        </div>
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4">
          <div className="text-[11px] font-bold uppercase text-amber-700">Low Stock SKUs</div>
          <div className="text-xl font-extrabold text-amber-900 tabular-nums mt-1">{lowCount}</div>
        </div>
        <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-4">
          <div className="text-[11px] font-bold uppercase text-rose-700">Expiring (&le;45 Days)</div>
          <div className="text-xl font-extrabold text-rose-900 tabular-nums mt-1">{expCount}</div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'catalog', label: `All Items (${items.length})`, icon: Snowflake },
              { id: 'low', label: `Low Stock (${lowCount})`, icon: AlertTriangle },
              { id: 'expiry', label: `Near Expiry (${expCount})`, icon: AlertTriangle },
              { id: 'logs', label: `Adjustment Log (${stockLogs.length})`, icon: History },
            ].map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    tab === t.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              )
            })}
          </div>
          {tab !== 'logs' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search SKU, batch, brand..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-slate-50 w-48"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white font-medium"
              >
                <option value="All">All Categories</option>
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {tab === 'logs' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">Date</th>
                  <th className="py-2.5 px-3 text-left">Item</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-4 text-left">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-4 text-slate-600">{formatDate(l.date)}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{l.itemName}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.type === 'add'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {l.type === 'add' ? 'Stock In' : 'Reduced'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                      {l.type === 'add' ? '+' : '-'}
                      {l.qty}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{l.reason}</td>
                  </tr>
                ))}
                {stockLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No manual stock adjustments recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">SKU / Item</th>
                  <th className="py-2.5 px-3 text-left">Batch &amp; Chamber</th>
                  <th className="py-2.5 px-3 text-right">Purchase</th>
                  <th className="py-2.5 px-3 text-right">Sale Rate</th>
                  <th className="py-2.5 px-3 text-center">Auto Scheme</th>
                  <th className="py-2.5 px-3 text-center">GST</th>
                  <th className="py-2.5 px-3 text-right">Stock Qty</th>
                  <th className="py-2.5 px-3 text-center">Web</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredItems.map((i) => {
                  const low = Number(i.stock) <= Number(i.minStock || 5)
                  const exp = i.expiryDate && isExpiringSoon(i.expiryDate, 45)
                  const margin =
                    i.purchasePrice > 0
                      ? Math.round(((i.salePrice - i.purchasePrice) / i.purchasePrice) * 100)
                      : 0
                  return (
                    <tr key={i.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{i.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {i.sku} · {i.brand} · {i.category} · HSN {i.hsn}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-medium text-slate-700">{i.freezerLoc || '-'}</div>
                        <div
                          className={`text-[10px] ${
                            exp ? 'text-rose-600 font-bold' : 'text-slate-500'
                          }`}
                        >
                          {i.batchNo || 'No batch'} · Exp: {i.expiryDate ? formatDate(i.expiryDate) : '-'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        {formatINR(i.purchasePrice, 0)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="font-bold text-slate-900">{formatINR(i.salePrice, 0)}</div>
                        <div className="text-[10px] text-emerald-700 font-semibold">+{margin}% margin</div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {(() => {
                          const sch = resolveAutoScheme(i, 1, schemes)
                          if (sch.schemePct > 0) {
                            return (
                              <span
                                title={sch.schemeName}
                                className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10px]"
                              >
                                {sch.schemePct}%
                              </span>
                            )
                          }
                          return <span className="text-[10px] text-slate-400">-</span>
                        })()}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {i.gstRate}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                            low ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {i.stock} {i.unit}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {i.showOnStorefront !== false ? (
                          <span
                            title="Live on public storefront"
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-50 text-indigo-600"
                          >
                            <Globe className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Hidden</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openAdjust(i)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 text-[10px] font-bold inline-flex items-center gap-1"
                            title="Adjust Stock"
                          >
                            <SlidersHorizontal className="w-3 h-3" /> Adjust
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(i)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
                            title="Edit SKU"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete "${i.name}" from inventory?`)) {
                                deleteItem(i.id)
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            title="Delete SKU"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No matching items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Item Modal */}
      <Modal
        open={itemModal}
        onClose={() => setItemModal(false)}
        maxWidth="max-w-3xl"
        title={editing ? 'Edit Ice Cream SKU' : 'Add New Ice Cream SKU'}
        subtitle="Changes automatically sync to your public storefront catalog"
        footer={
          <>
            <button
              type="button"
              onClick={() => setItemModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="item-form"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              {editing ? 'Update Item' : 'Save Item'}
            </button>
          </>
        }
      >
        <form id="item-form" onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Item Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Kesar Pista Party Pack (1L)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                SKU Code
              </label>
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Brand</label>
              <input
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                HSN Code
              </label>
              <input
                value={form.hsn}
                onChange={(e) => setForm({ ...form, hsn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Unit
              </label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Pack Details
              </label>
              <input
                value={form.packInfo}
                onChange={(e) => setForm({ ...form, packInfo: e.target.value })}
                placeholder="e.g. Box of 12 × 100ml"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Purchase Rate (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.purchasePrice}
                onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Sale Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.salePrice}
                onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                MRP (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.mrp}
                onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                GST Rate (%)
              </label>
              <select
                value={form.gstRate}
                onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {GST_RATES.map((r) => (
                  <option key={r} value={r}>
                    {r}%
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-amber-700 uppercase mb-1">
                Default Scheme %
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="any"
                value={form.defaultSchemePct ?? 0}
                onChange={(e) => setForm({ ...form, defaultSchemePct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/70 text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Current Stock
              </label>
              <input
                type="number"
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Min Alert Qty
              </label>
              <input
                type="number"
                min={0}
                value={form.minStock}
                onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Batch No.
              </label>
              <input
                value={form.batchNo}
                onChange={(e) => setForm({ ...form, batchNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Freezer Chamber Location
              </label>
              <input
                value={form.freezerLoc}
                onChange={(e) => setForm({ ...form, freezerLoc: e.target.value })}
                placeholder="Chamber A · Rack 1"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-5 pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.taxInclusive}
                  onChange={(e) => setForm({ ...form, taxInclusive: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                Rate includes GST
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showOnStorefront !== false}
                  onChange={(e) => setForm({ ...form, showOnStorefront: e.target.checked })}
                  className="rounded accent-rose-600"
                />
                Show on Storefront
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Storefront Product Image (URL or Upload)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={(form.imageUrl || '').startsWith('data:') ? '(Custom uploaded photo)' : form.imageUrl || ''}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="Paste image URL or click Upload"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-indigo-600">
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      try {
                        const dataUrl = await fileToCompressedDataUrl(file, 640, 0.78)
                        setForm((prev) => ({ ...prev, imageUrl: dataUrl }))
                      } catch {
                        // ignore invalid image
                      }
                    }
                    e.target.value = ''
                  }}
                />
              </label>
              {form.imageUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: '' })}
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Storefront Description
            </label>
            <input
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </form>
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal
        open={adjModal}
        onClose={() => setAdjModal(false)}
        maxWidth="max-w-md"
        title="Adjust Stock"
        subtitle={adjTarget ? `${adjTarget.name} · Current: ${adjTarget.stock} ${adjTarget.unit}` : ''}
        footer={
          <>
            <button
              type="button"
              onClick={() => setAdjModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="adj-form"
              className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              Save Adjustment
            </button>
          </>
        }
      >
        <form id="adj-form" onSubmit={handleSaveAdj} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAdjForm({ ...adjForm, type: 'add', reason: 'New batch received' })}
              className={`py-2.5 rounded-xl text-xs font-bold border ${
                adjForm.type === 'add'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              + Add Stock (In)
            </button>
            <button
              type="button"
              onClick={() =>
                setAdjForm({ ...adjForm, type: 'reduce', reason: 'Melted / Damaged stock' })
              }
              className={`py-2.5 rounded-xl text-xs font-bold border ${
                adjForm.type === 'reduce'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              - Reduce Stock (Out)
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                required
                value={adjForm.qty}
                onChange={(e) => setAdjForm({ ...adjForm, qty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Date
              </label>
              <input
                type="date"
                value={adjForm.date}
                onChange={(e) => setAdjForm({ ...adjForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Reason
            </label>
            <select
              value={adjForm.reason}
              onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option>New batch received</option>
              <option>Opening count correction</option>
              <option>Melted / Damaged stock</option>
              <option>Expired batch write-off</option>
              <option>Promotional / Tasting sample</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  )
}
