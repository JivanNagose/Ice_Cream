import { useMemo, useState } from 'react'
import { Plus, Percent, Edit3, Trash2, CheckCircle2, XCircle, Sparkles, Globe } from 'lucide-react'
import Modal from '../shared/Modal'
import { useStore } from '../../context/StoreContext'
import { formatDate, ITEM_CATEGORIES } from '../../utils/formatters'

export default function SchemesView() {
  const { state, upsertScheme, deleteScheme, toggleSchemeActive } = useStore()
  const { schemes = [], items, parties } = state

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    name: '',
    schemePct: 3,
    scope: 'category',
    targetValue: 'Family Packs',
    minQty: 1,
    partyId: 'All',
    validFrom: '',
    validTo: '',
    active: true,
    showOnStorefront: true,
    notes: '',
  })

  const brands = useMemo(() => {
    const s = new Set(items.map((i) => i.brand).filter(Boolean))
    return Array.from(s)
  }, [items])

  const openAdd = () => {
    setEditing(null)
    setForm({
      name: '',
      schemePct: 3,
      scope: 'category',
      targetValue: ITEM_CATEGORIES[0],
      minQty: 1,
      partyId: 'All',
      validFrom: '',
      validTo: '',
      active: true,
      showOnStorefront: true,
      notes: '',
    })
    setModalOpen(true)
  }

  const openEdit = (scheme) => {
    setEditing(scheme)
    setForm({ ...scheme })
    setModalOpen(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    upsertScheme({
      ...form,
      id: editing?.id,
      schemePct: Math.min(100, Math.max(0, Number(form.schemePct || 0))),
      minQty: Math.max(0, Number(form.minQty || 0)),
      targetValue: form.scope === 'all' ? '' : form.targetValue,
    })
    setModalOpen(false)
  }

  const describeScope = (s) => {
    if (s.scope === 'all') return 'All Products'
    if (s.scope === 'category') return `Category: ${s.targetValue}`
    if (s.scope === 'brand') return `Brand: ${s.targetValue}`
    if (s.scope === 'item') {
      const itm = items.find((i) => i.id === s.targetValue)
      return `Item: ${itm ? itm.name : s.targetValue}`
    }
    return 'All'
  }

  const activeCount = schemes.filter((s) => s.active).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Schemes Master (%)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure trade schemes once in % — Jivan automatically deducts them before GST on every matching invoice &amp; storefront order
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> New % Scheme Rule
        </button>
      </div>

      {/* Info Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-extrabold">How Automatic Scheme Deduction Works</div>
            <div className="text-amber-900/80 mt-0.5">
              <strong>Gross (Qty × Rate)</strong> → deducts matching <strong>Scheme %</strong> first → deducts cash/trade <strong>Discount %</strong> next → calculates <strong>CGST/SGST/IGST</strong> strictly on the remaining taxable value.
            </div>
          </div>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-white border border-amber-200 font-extrabold tabular-nums">
          {activeCount} / {schemes.length} Active Rules
        </div>
      </div>

      {/* Scheme Cards */}
      {schemes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center space-y-3">
          <Percent className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="font-bold text-slate-800">No scheme rules configured yet</div>
          <p className="text-xs text-slate-500">Create your first % scheme rule and it will auto-apply in bills.</p>
          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
          >
            + Add Scheme Rule
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {schemes.map((s) => {
            const party =
              s.partyId && s.partyId !== 'All'
                ? parties.find((p) => p.id === s.partyId)?.name || 'Specific Party'
                : 'All Parties'
            return (
              <div
                key={s.id}
                className={`rounded-2xl border p-5 bg-white shadow-sm flex flex-col gap-3 transition-all ${
                  s.active ? 'border-amber-200' : 'border-slate-200 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold tabular-nums">
                      <Percent className="w-3 h-3" /> {s.schemePct}% Pre-GST Scheme
                    </span>
                    <h3 className="font-sans text-base font-extrabold text-slate-900 mt-2 leading-snug">
                      {s.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSchemeActive(s.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      s.active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {s.active ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                    {s.active ? 'Active' : 'Paused'}
                  </button>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs space-y-1.5 text-slate-700">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Applies To</span>
                    <span className="font-bold text-slate-900 text-right">{describeScope(s)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Minimum Qty</span>
                    <span className="font-bold tabular-nums">{s.minQty || 0}+ units</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Party</span>
                    <span className="font-semibold text-right truncate max-w-[160px]">{party}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Validity</span>
                    <span className="font-medium text-right">
                      {s.validFrom || s.validTo
                        ? `${s.validFrom ? formatDate(s.validFrom) : 'Any'} – ${
                            s.validTo ? formatDate(s.validTo) : 'Ongoing'
                          }`
                        : 'Always Active'}
                    </span>
                  </div>
                </div>

                {s.notes && <p className="text-[11px] text-slate-500 leading-relaxed">{s.notes}</p>}

                <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600">
                    <Globe className="w-3 h-3" />
                    {s.showOnStorefront !== false ? 'Badge shown on web' : 'Admin bills only'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                      title="Edit Scheme"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete scheme "${s.name}"?`)) {
                          deleteScheme(s.id)
                        }
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Delete Scheme"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add / Edit Scheme Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
        title={editing ? 'Edit % Scheme Rule' : 'New % Scheme Rule'}
        subtitle="Auto-applies before GST whenever a matching line is added to an invoice or cart"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="scheme-form"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold"
            >
              {editing ? 'Update Scheme' : 'Save Scheme Rule'}
            </button>
          </>
        }
      >
        <form id="scheme-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                Scheme Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Summer Tub Scheme 4%"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-amber-700 mb-1">
                Scheme % *
              </label>
              <input
                required
                type="number"
                min={0.1}
                max={100}
                step="any"
                value={form.schemePct}
                onChange={(e) => setForm({ ...form, schemePct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/70 text-sm font-extrabold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                Apply Scope
              </label>
              <select
                value={form.scope}
                onChange={(e) => {
                  const sc = e.target.value
                  const defTarget =
                    sc === 'category'
                      ? ITEM_CATEGORIES[0]
                      : sc === 'brand'
                        ? brands[0] || ''
                        : sc === 'item'
                          ? items[0]?.id || ''
                          : ''
                  setForm({ ...form, scope: sc, targetValue: defTarget })
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="all">All Products</option>
                <option value="category">Specific Category</option>
                <option value="brand">Specific Brand</option>
                <option value="item">Specific Item / SKU</option>
              </select>
            </div>

            {form.scope !== 'all' && (
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                  Select {form.scope}
                </label>
                {form.scope === 'category' && (
                  <select
                    value={form.targetValue}
                    onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
                {form.scope === 'brand' && (
                  <select
                    value={form.targetValue}
                    onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                )}
                {form.scope === 'item' && (
                  <select
                    value={form.targetValue}
                    onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                Minimum Qty to Trigger
              </label>
              <input
                type="number"
                min={0}
                value={form.minQty}
                onChange={(e) => setForm({ ...form, minQty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                Customer / Party Filter
              </label>
              <select
                value={form.partyId || 'All'}
                onChange={(e) => setForm({ ...form, partyId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="All">All Parties</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                Valid From (Optional)
              </label>
              <input
                type="date"
                value={form.validFrom || ''}
                onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                Valid To (Optional)
              </label>
              <input
                type="date"
                value={form.validTo || ''}
                onChange={(e) => setForm({ ...form, validTo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Notes / Offer Details
            </label>
            <input
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Valid on morning cash/credit wholesale orders"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active !== false}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="rounded accent-emerald-600"
              />
              Scheme Active (auto-apply in bills)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showOnStorefront !== false}
                onChange={(e) => setForm({ ...form, showOnStorefront: e.target.checked })}
                className="rounded accent-amber-500"
              />
              Show Scheme Badge on Storefront
            </label>
          </div>
        </form>
      </Modal>
    </div>
  )
}
