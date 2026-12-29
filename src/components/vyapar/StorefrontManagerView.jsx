import { useState } from 'react'
import { Upload, Save, Image as ImageIcon, Globe, Eye, EyeOff, RotateCcw } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import {
  fileToCompressedDataUrl,
  formatINR,
  GST_RATES,
  PRESET_STOREFRONT_IMAGES,
} from '../../utils/formatters'

export default function StorefrontManagerView({ onOpenStorefront }) {
  const { state, updateSettings, upsertItem, notify } = useStore()
  const { settings, items } = state

  const [bannerForm, setBannerForm] = useState({
    promoText: settings.promoText || '',
    heroBadge: settings.heroBadge || '',
    heroImage: settings.heroImage || '/images/hero-icecream.jpg',
    categoryCards: settings.categoryCards || [],
  })

  const [activeTab, setActiveTab] = useState('products') // 'products' | 'banners'

  const handleUpload = async (file, onDone, maxWidth = 800) => {
    try {
      const dataUrl = await fileToCompressedDataUrl(file, maxWidth, 0.78)
      onDone(dataUrl)
      notify('Image uploaded & ready')
    } catch (e) {
      notify(e.message || 'Could not process image', 'error')
    }
  }

  const handleSaveBanners = (e) => {
    e.preventDefault()
    updateSettings({
      promoText: bannerForm.promoText,
      heroBadge: bannerForm.heroBadge,
      heroImage: bannerForm.heroImage,
      categoryCards: bannerForm.categoryCards,
    })
  }

  const updateCard = (idx, patch) => {
    setBannerForm((prev) => ({
      ...prev,
      categoryCards: prev.categoryCards.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }))
  }

  const updateItemField = (item, patch) => {
    upsertItem({ ...item, ...patch })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Storefront Images &amp; Price Manager
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload images, paste URLs, or pick presets — updates your public website instantly
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenStorefront}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-rose-600 transition-colors"
        >
          <Globe className="w-4 h-4" /> Preview Live Website
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            activeTab === 'products'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Product Images &amp; Prices ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('banners')}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            activeTab === 'banners'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Hero Banner &amp; Category Cards
        </button>
      </div>

      {/* Product Images & Prices Grid */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item) => {
            const imgSrc =
              item.imageUrl ||
              settings.categoryImages?.[item.category] ||
              '/images/cat-family-packs.jpg'
            return (
              <ProductEditorCard
                key={item.id}
                item={item}
                imgSrc={imgSrc}
                onSave={(patch) => updateItemField(item, patch)}
                onUploadFile={handleUpload}
              />
            )
          })}
        </div>
      )}

      {/* Hero Banner & Category Cards */}
      {activeTab === 'banners' && (
        <form onSubmit={handleSaveBanners} className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="font-sans text-sm font-bold text-slate-900 inline-flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-rose-600" /> Hero Banner &amp; Promo Strip
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-amber-50">
                  <img
                    src={bannerForm.heroImage || '/images/hero-icecream.jpg'}
                    alt="Hero preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = '/images/hero-icecream.jpg'
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700">
                    <Upload className="w-3.5 h-3.5" /> Upload Hero Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) {
                          handleUpload(f, (url) => setBannerForm((p) => ({ ...p, heroImage: url })), 1200)
                        }
                        e.target.value = ''
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setBannerForm((p) => ({ ...p, heroImage: '/images/hero-icecream.jpg' }))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                  >
                    <RotateCcw className="w-3 h-3" /> Default
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                    Hero Image URL or Preset
                  </label>
                  <input
                    type="text"
                    value={bannerForm.heroImage?.startsWith('data:') ? '(Uploaded image stored locally)' : bannerForm.heroImage}
                    onChange={(e) => setBannerForm((p) => ({ ...p, heroImage: e.target.value }))}
                    placeholder="/images/hero-icecream.jpg or https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {PRESET_STOREFRONT_IMAGES.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setBannerForm((p) => ({ ...p, heroImage: preset.url }))}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          bannerForm.heroImage === preset.url
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                    Top Promo Bar Text
                  </label>
                  <input
                    value={bannerForm.promoText}
                    onChange={(e) => setBannerForm((p) => ({ ...p, promoText: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                    Hero Badge Pill
                  </label>
                  <input
                    value={bannerForm.heroBadge}
                    onChange={(e) => setBannerForm((p) => ({ ...p, heroBadge: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3 Category Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {bannerForm.categoryCards.map((card, idx) => (
              <div
                key={card.id || idx}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
              >
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-amber-50 border border-slate-200">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = '/images/cat-family-packs.jpg'
                    }}
                  />
                </div>
                <label className="cursor-pointer w-full py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-800 hover:text-indigo-800 text-xs font-bold flex items-center justify-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Upload Card Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) handleUpload(f, (url) => updateCard(idx, { image: url }), 800)
                      e.target.value = ''
                    }}
                  />
                </label>
                <input
                  value={card.image?.startsWith('data:') ? '(Uploaded image)' : card.image}
                  onChange={(e) => updateCard(idx, { image: e.target.value })}
                  placeholder="Image URL..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <input
                  value={card.title}
                  onChange={(e) => updateCard(idx, { title: e.target.value })}
                  placeholder="Card title"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                />
                <textarea
                  rows={2}
                  value={card.desc}
                  onChange={(e) => updateCard(idx, { desc: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs resize-none"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 shadow-sm"
          >
            <Save className="w-4 h-4" /> Save Storefront Banners
          </button>
        </form>
      )}
    </div>
  )
}

function ProductEditorCard({ item, imgSrc, onSave, onUploadFile }) {
  const [salePrice, setSalePrice] = useState(item.salePrice)
  const [mrp, setMrp] = useState(item.mrp)
  const [gstRate, setGstRate] = useState(item.gstRate)
  const [imageUrl, setImageUrl] = useState(item.imageUrl || '')
  const [packInfo, setPackInfo] = useState(item.packInfo || '')
  const [visible, setVisible] = useState(item.showOnStorefront !== false)

  const preview = imageUrl || imgSrc

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="relative h-36 bg-amber-50 overflow-hidden">
        <img
          src={preview}
          alt={item.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.onerror = null
            e.currentTarget.src = '/images/cat-family-packs.jpg'
          }}
        />
        <button
          type="button"
          onClick={() => {
            const next = !visible
            setVisible(next)
            onSave({ showOnStorefront: next })
          }}
          className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold shadow ${
            visible ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200'
          }`}
        >
          {visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          {visible ? 'Visible' : 'Hidden'}
        </button>
        <div className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded bg-slate-950/70 text-white text-[10px] font-bold">
          {item.sku} · {item.brand}
        </div>
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col">
        <div>
          <div className="font-bold text-sm text-slate-900 leading-snug">{item.name}</div>
          <div className="text-[11px] text-slate-500">
            Cost: {formatINR(item.purchasePrice, 0)} · Stock: {item.stock} {item.unit}
          </div>
        </div>

        {/* Image Upload / URL */}
        <div className="space-y-1.5">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={imageUrl.startsWith('data:') ? '(Custom uploaded photo)' : imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Paste image URL (optional)"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
            />
            <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-indigo-600 shrink-0">
              <Upload className="w-3 h-3" /> Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) onUploadFile(f, (url) => setImageUrl(url), 640)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          {imageUrl && (
            <button
              type="button"
              onClick={() => setImageUrl('')}
              className="text-[10px] font-semibold text-rose-600 hover:underline"
            >
              Reset to category photo
            </button>
          )}
        </div>

        {/* Price Controls */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
              Sale Price
            </label>
            <input
              type="number"
              min={0}
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
              MRP
            </label>
            <input
              type="number"
              min={0}
              value={mrp}
              onChange={(e) => setMrp(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
              GST %
            </label>
            <select
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="w-full px-1.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
            >
              {GST_RATES.map((r) => (
                <option key={r} value={r}>
                  {r}%
                </option>
              ))}
            </select>
          </div>
        </div>

        <input
          type="text"
          value={packInfo}
          onChange={(e) => setPackInfo(e.target.value)}
          placeholder="Pack Info (e.g. Box of 6 × 700ml)"
          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
        />

        <button
          type="button"
          onClick={() =>
            onSave({
              salePrice: Number(salePrice || 0),
              mrp: Number(mrp || 0),
              gstRate: Number(gstRate || 0),
              imageUrl,
              packInfo,
              showOnStorefront: visible,
            })
          }
          className="mt-auto w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Save className="w-3.5 h-3.5" /> Update Storefront
        </button>
      </div>
    </div>
  )
}
