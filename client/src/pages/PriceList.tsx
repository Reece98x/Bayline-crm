import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Search,
  Plus,
  Printer,
  Edit2,
  Check,
  X,
  DoorOpen,
  Wrench,
  Clock,
  Star,
  Package,
  Eye,
  EyeOff,
} from 'lucide-react'
import { PriceItem } from '../types'

const CATEGORY_ICONS: Record<string, typeof DoorOpen> = {
  'Internal Doors': DoorOpen,
  'External Doors': DoorOpen,
  'Bi-fold Doors': DoorOpen,
  'Accessories': Wrench,
  'Labour': Clock,
  'Bespoke': Star,
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'Internal Doors': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  'External Doors': { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  'Bi-fold Doors': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  'Accessories': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  'Labour': { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
  'Bespoke': { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
}

function formatCurrency(n: number): string {
  if (n === 0) return 'POA'
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

interface EditingItem {
  id: string
  price: string
  name: string
  description: string
}

export default function PriceList() {
  const [items, setItems] = useState<PriceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [categories, setCategories] = useState<string[]>([])
  const [editingItem, setEditingItem] = useState<EditingItem | null>(null)
  const [saving, setSaving] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newItem, setNewItem] = useState({
    category: 'Internal Doors',
    name: '',
    description: '',
    unit: 'each',
    price: '',
    vat_applicable: true,
  })

  const fetchItems = () => {
    setLoading(true)
    axios.get<PriceItem[]>('/api/price-list')
      .then(res => {
        setItems(res.data)
        const cats = Array.from(new Set(res.data.map(i => i.category)))
        setCategories(cats)
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchItems()
  }, [])

  const handleToggleActive = async (item: PriceItem) => {
    try {
      await axios.put(`/api/price-list/${item.id}`, { is_active: !item.is_active })
      fetchItems()
    } catch (err) {
      console.error(err)
    }
  }

  const startEdit = (item: PriceItem) => {
    setEditingItem({
      id: item.id,
      price: String(item.price),
      name: item.name,
      description: item.description || '',
    })
  }

  const cancelEdit = () => setEditingItem(null)

  const saveEdit = async (item: PriceItem) => {
    if (!editingItem) return
    setSaving(true)
    try {
      await axios.put(`/api/price-list/${item.id}`, {
        price: parseFloat(editingItem.price) || 0,
        name: editingItem.name,
        description: editingItem.description,
      })
      setEditingItem(null)
      fetchItems()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const handleAddItem = async () => {
    if (!newItem.name.trim()) return alert('Name is required')
    try {
      await axios.post('/api/price-list', {
        ...newItem,
        price: parseFloat(newItem.price) || 0,
      })
      setShowAddModal(false)
      setNewItem({ category: 'Internal Doors', name: '', description: '', unit: 'each', price: '', vat_applicable: true })
      fetchItems()
    } catch (err) {
      console.error(err)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this item?')) return
    try {
      await axios.delete(`/api/price-list/${id}`)
      fetchItems()
    } catch (err) {
      console.error(err)
    }
  }

  const filteredItems = items.filter(item => {
    const matchesSearch = !search ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase()) ||
      (item.description || '').toLowerCase().includes(search.toLowerCase())
    const matchesCategory = activeCategory === 'All' || item.category === activeCategory
    return matchesSearch && matchesCategory
  })

  const groupedItems = categories.reduce((acc, cat) => {
    acc[cat] = filteredItems.filter(i => i.category === cat)
    return acc
  }, {} as Record<string, PriceItem[]>)

  return (
    <div className="p-6 space-y-5">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search items..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>

        <div className="flex gap-2 ml-auto">
          <button
            onClick={() => window.print()}
            className="btn-secondary"
          >
            <Printer size={15} />
            Print / Export PDF
          </button>
          <button onClick={() => setShowAddModal(true)} className="btn-primary">
            <Plus size={16} />
            Add Item
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveCategory('All')}
          className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeCategory === 'All'
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'
          }`}
        >
          All Items
        </button>
        {categories.map(cat => {
          const colors = CATEGORY_COLORS[cat] || { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' }
          const Icon = CATEGORY_ICONS[cat] || Package
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                activeCategory === cat
                  ? `${colors.bg} ${colors.text} ${colors.border}`
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <Icon size={14} />
              {cat}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {(activeCategory === 'All' ? categories : [activeCategory]).map(cat => {
            const catItems = groupedItems[cat] || []
            if (catItems.length === 0) return null
            const colors = CATEGORY_COLORS[cat] || { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' }
            const Icon = CATEGORY_ICONS[cat] || Package

            return (
              <div key={cat}>
                <div className={`flex items-center gap-2 mb-3 px-3 py-2 rounded-lg ${colors.bg} border ${colors.border}`}>
                  <Icon size={16} className={colors.text} />
                  <h2 className={`font-semibold ${colors.text}`}>{cat}</h2>
                  <span className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full bg-white/50`}>
                    {catItems.length} items
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {catItems.map(item => {
                    const isEditing = editingItem?.id === item.id
                    return (
                      <div
                        key={item.id}
                        className={`card p-4 transition-all ${!item.is_active ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editingItem.name}
                                onChange={e => setEditingItem(prev => prev ? { ...prev, name: e.target.value } : null)}
                                className="input-field text-sm font-semibold mb-1"
                              />
                            ) : (
                              <h3 className={`font-semibold text-gray-900 text-sm leading-tight ${!item.is_active ? 'line-through' : ''}`}>
                                {item.name}
                              </h3>
                            )}
                            <p className="text-xs text-gray-400 mt-0.5">per {item.unit}</p>
                          </div>
                          <div className="ml-3 flex-shrink-0 text-right">
                            {isEditing ? (
                              <input
                                type="number"
                                value={editingItem.price}
                                onChange={e => setEditingItem(prev => prev ? { ...prev, price: e.target.value } : null)}
                                className="input-field text-right w-28 text-base font-bold"
                                min="0"
                                step="0.01"
                              />
                            ) : (
                              <p className="text-lg font-bold text-gray-900">
                                {formatCurrency(item.price)}
                              </p>
                            )}
                            {item.vat_applicable && item.price > 0 && !isEditing && (
                              <p className="text-xs text-gray-400">+VAT</p>
                            )}
                          </div>
                        </div>

                        {isEditing ? (
                          <input
                            type="text"
                            value={editingItem.description}
                            onChange={e => setEditingItem(prev => prev ? { ...prev, description: e.target.value } : null)}
                            className="input-field text-xs mb-2"
                            placeholder="Description"
                          />
                        ) : (
                          item.description && (
                            <p className="text-xs text-gray-500 mb-3 line-clamp-2">{item.description}</p>
                          )
                        )}

                        <div className="flex items-center gap-1 pt-2 border-t border-gray-100">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => saveEdit(item)}
                                disabled={saving}
                                className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-green-50 text-green-600 rounded-lg text-xs font-medium hover:bg-green-100"
                              >
                                <Check size={12} /> Save
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-200"
                              >
                                <X size={12} /> Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEdit(item)}
                                className="flex items-center gap-1 px-2 py-1.5 text-xs text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              >
                                <Edit2 size={12} /> Edit
                              </button>
                              <button
                                onClick={() => handleToggleActive(item)}
                                className="flex items-center gap-1 px-2 py-1.5 text-xs text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                              >
                                {item.is_active ? <EyeOff size={12} /> : <Eye size={12} />}
                                {item.is_active ? 'Hide' : 'Show'}
                              </button>
                              <button
                                onClick={() => handleDelete(item.id)}
                                className="flex items-center gap-1 px-2 py-1.5 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors ml-auto"
                              >
                                <X size={12} /> Del
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}

          {filteredItems.length === 0 && (
            <div className="py-12 text-center">
              <Package size={32} className="mx-auto text-gray-300 mb-2" />
              <p className="text-gray-500">No items found</p>
            </div>
          )}
        </div>
      )}

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Add Price List Item</h2>
              <button onClick={() => setShowAddModal(false)}>
                <X size={20} className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="label">Category</label>
                <select
                  value={newItem.category}
                  onChange={e => setNewItem(f => ({ ...f, category: e.target.value }))}
                  className="input-field"
                >
                  {[...categories, 'Internal Doors', 'External Doors', 'Bi-fold Doors', 'Accessories', 'Labour', 'Bespoke']
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .map(c => <option key={c} value={c}>{c}</option>)
                  }
                </select>
              </div>
              <div>
                <label className="label">Name *</label>
                <input
                  type="text"
                  value={newItem.name}
                  onChange={e => setNewItem(f => ({ ...f, name: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea
                  value={newItem.description}
                  onChange={e => setNewItem(f => ({ ...f, description: e.target.value }))}
                  className="input-field"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Unit</label>
                  <input
                    type="text"
                    value={newItem.unit}
                    onChange={e => setNewItem(f => ({ ...f, unit: e.target.value }))}
                    className="input-field"
                    placeholder="each, set, day..."
                  />
                </div>
                <div>
                  <label className="label">Price (£) - 0 for POA</label>
                  <input
                    type="number"
                    value={newItem.price}
                    onChange={e => setNewItem(f => ({ ...f, price: e.target.value }))}
                    className="input-field"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="vat"
                  checked={newItem.vat_applicable}
                  onChange={e => setNewItem(f => ({ ...f, vat_applicable: e.target.checked }))}
                  className="rounded border-gray-300"
                />
                <label htmlFor="vat" className="text-sm text-gray-700">VAT applicable</label>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setShowAddModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleAddItem} className="btn-primary">Add Item</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
