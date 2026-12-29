import { useRef, useState } from 'react'
import { Save, Download, Upload, RotateCcw, Building2, Landmark, Shield, Lock } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { INDIAN_STATES } from '../../utils/formatters'

export default function SettingsView() {
  const { state, updateSettings, exportBackupJSON, importBackupJSON, resetDemoData } = useStore()
  const [form, setForm] = useState({ ...state.settings })
  const fileRef = useRef(null)

  const handleSave = (e) => {
    e.preventDefault()
    updateSettings({
      ...form,
      nextInvoiceSeq: Number(form.nextInvoiceSeq || 1),
      openingCashBalance: Number(form.openingCashBalance || 0),
      openingBankBalance: Number(form.openingBankBalance || 0),
      openingUpiBalance: Number(form.openingUpiBalance || 0),
    })
  }

  const handleImportFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      importBackupJSON(String(reader.result || ''))
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
          Agency Settings &amp; Data Backup
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Customize business branding, GSTIN, FSSAI, UPI QR code &amp; invoice numbering (syncs to storefront &amp; PDF bills)
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="font-sans text-sm font-bold text-slate-900 inline-flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" /> Business &amp; GST Profile
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Agency Name</label>
              <input
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Owner Name</label>
              <input
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Tagline</label>
              <input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Email</label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">GSTIN</label>
              <input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">FSSAI License No.</label>
              <input
                value={form.fssai}
                onChange={(e) => setForm({ ...form, fssai: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">State</label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Pincode</label>
                <input
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Invoice Prefix</label>
              <input
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Next Invoice Seq #</label>
              <input
                type="number"
                value={form.nextInvoiceSeq}
                onChange={(e) => setForm({ ...form, nextInvoiceSeq: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="font-sans text-sm font-bold text-slate-900 inline-flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-600" /> Bank, UPI QR &amp; Invoice Terms
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Bank Name</label>
              <input
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Account Number</label>
              <input
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">IFSC Code</label>
              <input
                value={form.ifsc}
                onChange={(e) => setForm({ ...form, ifsc: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">UPI ID (Live QR on Invoices)</label>
              <input
                value={form.upiId}
                onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="sm:col-span-2 grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Opening Cash</label>
                <input
                  type="number"
                  value={form.openingCashBalance}
                  onChange={(e) => setForm({ ...form, openingCashBalance: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Opening Bank</label>
                <input
                  type="number"
                  value={form.openingBankBalance}
                  onChange={(e) => setForm({ ...form, openingBankBalance: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Opening UPI</label>
                <input
                  type="number"
                  value={form.openingUpiBalance}
                  onChange={(e) => setForm({ ...form, openingUpiBalance: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Invoice Terms &amp; Conditions
              </label>
              <textarea
                rows={4}
                value={form.terms}
                onChange={(e) => setForm({ ...form, terms: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-slate-700 inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-indigo-600" /> Jivan Admin Login Credentials
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Admin Username</label>
                <input
                  value={form.adminUsername || 'admin'}
                  onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Admin Password</label>
                <input
                  type="text"
                  value={form.adminPassword || 'jivan123'}
                  onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 shadow-sm"
            >
              <Save className="w-4 h-4" /> Save Settings
            </button>
          </div>
        </div>
      </form>

      {/* Backup & Restore */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <h2 className="font-sans text-sm font-bold text-slate-900 inline-flex items-center gap-2">
          <Shield className="w-4 h-4 text-rose-600" /> Backup, Restore &amp; Demo Data
        </h2>
        <p className="text-xs text-slate-600">
          All agency data is saved locally in your browser. Export a full JSON backup regularly so you can restore or move to another device anytime.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportBackupJSON}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
          >
            <Download className="w-4 h-4" /> Download Full Backup (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-bold hover:bg-slate-50"
          >
            <Upload className="w-4 h-4" /> Restore Backup JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset ALL data back to the initial FrostLine demo ice cream dataset?')) {
                resetDemoData()
                window.location.reload()
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 ml-auto"
          >
            <RotateCcw className="w-4 h-4" /> Reset to Demo Data
          </button>
        </div>
      </div>
    </div>
  )
}
