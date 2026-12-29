import { useState } from 'react'
import {
  LayoutDashboard,
  Users,
  Package,
  ReceiptIndianRupee,
  ShoppingCart,
  Wallet,
  BarChart3,
  Settings,
  Store,
  Percent,
  Image as ImageIcon,
  LogOut,
  Menu,
  X,
  Plus,
  IceCreamCone,
  Download,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import DashboardView from './DashboardView'
import PartiesView from './PartiesView'
import ItemsView from './ItemsView'
import SchemesView from './SchemesView'
import SalesView from './SalesView'
import PurchasesExpensesView from './PurchasesExpensesView'
import CashBankView from './CashBankView'
import ReportsView from './ReportsView'
import SettingsView from './SettingsView'
import StorefrontManagerView from './StorefrontManagerView'
import DocumentBuilderModal from './DocumentBuilderModal'
import PaymentModal from './PaymentModal'
import InvoicePrintModal from '../shared/InvoicePrintModal'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'parties', label: 'Parties & Ledgers', icon: Users },
  { id: 'items', label: 'Items & Cold Room', icon: Package },
  { id: 'schemes', label: 'Schemes (%)', icon: Percent },
  { id: 'sales', label: 'Sale & Invoices', icon: ReceiptIndianRupee },
  { id: 'purchases', label: 'Purchases & Exp.', icon: ShoppingCart },
  { id: 'cashbank', label: 'Cash & Bank', icon: Wallet },
  { id: 'reports', label: 'Reports & GST', icon: BarChart3 },
  { id: 'storefront', label: 'Storefront CMS', icon: ImageIcon },
  { id: 'settings', label: 'Settings & Backup', icon: Settings },
]

export default function VyaparShell({ onBackToStorefront, onLogout }) {
  const { state, pendingOrdersCount, exportBackupJSON } = useStore()
  const [section, setSection] = useState('dashboard')
  const [subTab, setSubTab] = useState(undefined)
  const [mobileMenu, setMobileMenu] = useState(false)

  // Global modals inside Vyapar
  const [docModal, setDocModal] = useState({ open: false, kind: 'sale', doc: null })
  const [payModal, setPayModal] = useState({ open: false, type: 'in', partyId: '' })
  const [printState, setPrintState] = useState(null)

  const navigate = (nextSection, nextSubTab) => {
    setSection(nextSection)
    setSubTab(nextSubTab)
    setMobileMenu(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openNewSale = () => setDocModal({ open: true, kind: 'sale', doc: null })
  const openEditSale = (doc) => setDocModal({ open: true, kind: 'sale', doc })
  const openNewPurchase = () => setDocModal({ open: true, kind: 'purchase', doc: null })
  const openEditPurchase = (doc) => setDocModal({ open: true, kind: 'purchase', doc })
  const openNewPayment = (type = 'in', partyId = '') =>
    setPayModal({ open: true, type, partyId })
  const openPrintDoc = (doc, title = 'TAX INVOICE') => setPrintState({ doc, title })

  return (
    <div className="min-h-screen bg-slate-100/90 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-slate-950 text-slate-200 border-r border-slate-800 no-print sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 to-indigo-500 flex items-center justify-center text-white shadow-lg">
            <IceCreamCone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-base text-white truncate">
              {state.settings.businessName}
            </div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-indigo-300 font-bold">
              Jivan GST Suite
            </div>
          </div>
        </div>

        {/* Big Primary CTA */}
        <div className="px-4 pt-4 pb-2">
          <button
            type="button"
            onClick={openNewSale}
            className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg shadow-rose-900/40 transition-colors"
          >
            <Plus className="w-4 h-4" /> Create GST Invoice
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = section === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id, undefined)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.id === 'sales' && pendingOrdersCount > 0 && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
                    {pendingOrdersCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={exportBackupJSON}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Quick JSON Backup
          </button>
          <button
            type="button"
            onClick={onBackToStorefront}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
          >
            <Store className="w-3.5 h-3.5" /> View Public Website
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 text-rose-200 text-xs font-bold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout Admin
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 no-print"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenu(false)
          }}
        >
          <div className="w-64 bg-slate-950 text-white h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <span className="font-display font-bold text-base truncate">
                {state.settings.businessName}
              </span>
              <button type="button" onClick={() => setMobileMenu(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id, undefined)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold ${
                      section === item.id ? 'bg-indigo-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.id === 'sales' && pendingOrdersCount > 0 && (
                      <span className="px-1.5 rounded-full bg-amber-400 text-slate-950 text-[10px]">
                        {pendingOrdersCount}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="w-full py-2.5 rounded-xl bg-white/15 text-white text-xs font-bold flex items-center justify-center gap-2 mb-2"
            >
              <Store className="w-4 h-4" /> Public Storefront
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2 rounded-xl bg-rose-600/25 text-rose-200 text-xs font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs font-semibold text-slate-500 hidden sm:block truncate">
              GSTIN: <span className="font-bold text-slate-800">{state.settings.gstin}</span> ·{' '}
              {state.settings.state}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openNewSale}
              className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" /> Sale
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-amber-50/70 text-slate-800 text-xs font-bold hover:bg-amber-100 transition-colors"
            >
              <Store className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden sm:inline">Storefront</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors"
              title="Logout of Jivan Admin"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {section === 'dashboard' && (
            <DashboardView
              onNavigate={navigate}
              onNewSale={openNewSale}
              onNewPurchase={openNewPurchase}
              onNewPayment={openNewPayment}
              onPrintDoc={openPrintDoc}
            />
          )}
          {section === 'parties' && <PartiesView onNewPayment={openNewPayment} />}
          {section === 'items' && <ItemsView />}
          {section === 'schemes' && <SchemesView />}
          {section === 'sales' && (
            <SalesView
              initialSubTab={subTab || 'invoices'}
              onNewSale={openNewSale}
              onEditSale={openEditSale}
              onNewPayment={openNewPayment}
              onPrintDoc={openPrintDoc}
            />
          )}
          {section === 'purchases' && (
            <PurchasesExpensesView
              initialSubTab={subTab || 'bills'}
              onNewPurchase={openNewPurchase}
              onEditPurchase={openEditPurchase}
              onNewPayment={openNewPayment}
              onPrintDoc={openPrintDoc}
            />
          )}
          {section === 'cashbank' && <CashBankView />}
          {section === 'reports' && <ReportsView initialSubTab={subTab || 'pnl'} />}
          {section === 'storefront' && (
            <StorefrontManagerView onOpenStorefront={onBackToStorefront} />
          )}
          {section === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Modals */}
      <DocumentBuilderModal
        open={docModal.open}
        kind={docModal.kind}
        initialDoc={docModal.doc}
        onClose={() => setDocModal({ ...docModal, open: false })}
      />
      <PaymentModal
        open={payModal.open}
        type={payModal.type}
        defaultPartyId={payModal.partyId}
        onClose={() => setPayModal({ ...payModal, open: false })}
      />
      {printState && (
        <InvoicePrintModal
          doc={printState.doc}
          docTitle={printState.title}
          settings={state.settings}
          onClose={() => setPrintState(null)}
        />
      )}
    </div>
  )
}
