import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Building2,
  Briefcase,
  PoundSterling,
  X,
  User,
  Tag,
  LayoutGrid,
  List,
} from 'lucide-react'
import { Contact } from '../types'

interface ContactFormData {
  name: string
  email: string
  phone: string
  address: string
  company: string
  notes: string
  tags: string
}

const defaultForm: ContactFormData = {
  name: '',
  email: '',
  phone: '',
  address: '',
  company: '',
  notes: '',
  tags: '',
}

function parseTags(tags: string | string[]): string[] {
  if (Array.isArray(tags)) return tags
  try { return JSON.parse(tags) } catch { return [] }
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(amount)
}

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showModal, setShowModal] = useState(false)
  const [editContact, setEditContact] = useState<Contact | null>(null)
  const [form, setForm] = useState<ContactFormData>(defaultForm)
  const [saving, setSaving] = useState(false)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)

  const fetchContacts = () => {
    setLoading(true)
    axios.get<Contact[]>('/api/contacts', { params: { search: search || undefined } })
      .then(res => setContacts(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchContacts()
  }, [search])

  const openAddModal = () => {
    setEditContact(null)
    setForm(defaultForm)
    setShowModal(true)
  }

  const openEditModal = (contact: Contact) => {
    setEditContact(contact)
    const tags = parseTags(contact.tags)
    setForm({
      name: contact.name,
      email: contact.email || '',
      phone: contact.phone || '',
      address: contact.address || '',
      company: contact.company || '',
      notes: contact.notes || '',
      tags: tags.join(', '),
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) return alert('Name is required')
    setSaving(true)
    try {
      const tagsArray = form.tags.split(',').map(t => t.trim()).filter(Boolean)
      const payload = { ...form, tags: tagsArray }
      if (editContact) {
        await axios.put(`/api/contacts/${editContact.id}`, payload)
      } else {
        await axios.post('/api/contacts', payload)
      }
      setShowModal(false)
      fetchContacts()
    } catch (err) {
      console.error(err)
      alert('Failed to save contact')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this contact?')) return
    try {
      await axios.delete(`/api/contacts/${id}`)
      fetchContacts()
      if (selectedContact?.id === id) setSelectedContact(null)
    } catch (err) {
      console.error(err)
    }
  }

  const viewContact = async (contact: Contact) => {
    try {
      const res = await axios.get<Contact>(`/api/contacts/${contact.id}`)
      setSelectedContact(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="p-6 flex gap-6 h-full">
      {/* Main panel */}
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        {/* Top bar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48 max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search contacts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>

          <div className="flex border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'text-gray-400 hover:bg-gray-50'}`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-gray-400 hover:bg-gray-50'}`}
            >
              <List size={16} />
            </button>
          </div>

          <button onClick={openAddModal} className="btn-primary ml-auto">
            <Plus size={16} />
            Add Contact
          </button>
        </div>

        {/* Contacts */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {contacts.map(contact => {
              const tags = parseTags(contact.tags)
              return (
                <div
                  key={contact.id}
                  className="card p-4 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => viewContact(contact)}
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-sm flex-shrink-0">
                      {contact.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{contact.name}</p>
                      {contact.company && (
                        <p className="text-xs text-gray-500 truncate flex items-center gap-1">
                          <Building2 size={11} />{contact.company}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 mb-3">
                    {contact.email && (
                      <p className="text-xs text-gray-600 flex items-center gap-1.5 truncate">
                        <Mail size={12} className="text-gray-400 flex-shrink-0" />
                        {contact.email}
                      </p>
                    )}
                    {contact.phone && (
                      <p className="text-xs text-gray-600 flex items-center gap-1.5">
                        <Phone size={12} className="text-gray-400 flex-shrink-0" />
                        {contact.phone}
                      </p>
                    )}
                    {contact.address && (
                      <p className="text-xs text-gray-600 flex items-center gap-1.5 truncate">
                        <MapPin size={12} className="text-gray-400 flex-shrink-0" />
                        {contact.address}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 pt-2 border-t border-gray-100 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Briefcase size={11} />
                      {contact.jobs_count || 0} jobs
                    </span>
                    <span className="flex items-center gap-1">
                      <PoundSterling size={11} />
                      {formatCurrency(contact.total_spent || 0)}
                    </span>
                  </div>

                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {tags.map(tag => (
                        <span key={tag} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">
                          <Tag size={9} />{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 mt-3 pt-2 border-t border-gray-100">
                    <button
                      onClick={e => { e.stopPropagation(); openEditModal(contact) }}
                      className="flex-1 text-xs py-1 rounded bg-gray-100 hover:bg-blue-50 text-blue-600 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); handleDelete(contact.id) }}
                      className="flex-1 text-xs py-1 rounded bg-gray-100 hover:bg-red-50 text-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )
            })}
            {contacts.length === 0 && (
              <div className="col-span-3 py-12 text-center">
                <User size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-gray-500">No contacts found</p>
                <button onClick={openAddModal} className="btn-primary mt-3">Add First Contact</button>
              </div>
            )}
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Contact</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Company</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Jobs</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Total Spent</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {contacts.map(contact => (
                  <tr key={contact.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => viewContact(contact)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-medium text-xs">
                          {contact.name.charAt(0)}
                        </div>
                        <span className="font-medium text-gray-900">{contact.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <div>{contact.phone && <span className="block text-xs">{contact.phone}</span>}</div>
                      <div>{contact.email && <span className="block text-xs text-gray-400">{contact.email}</span>}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{contact.company || '-'}</td>
                    <td className="px-4 py-3 text-gray-900 font-medium text-xs">{contact.jobs_count || 0}</td>
                    <td className="px-4 py-3 text-gray-900 font-medium text-xs">{formatCurrency(contact.total_spent || 0)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={e => { e.stopPropagation(); openEditModal(contact) }}
                          className="text-xs px-2 py-1 bg-gray-100 hover:bg-blue-50 text-blue-600 rounded transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); handleDelete(contact.id) }}
                          className="text-xs px-2 py-1 bg-gray-100 hover:bg-red-50 text-red-600 rounded transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {contacts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-gray-400">No contacts found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Contact detail panel */}
      {selectedContact && (
        <div className="w-80 flex-shrink-0 flex flex-col gap-4">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Contact Details</h3>
              <button onClick={() => setSelectedContact(null)} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>
            <div className="text-center mb-4">
              <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg mx-auto mb-2">
                {selectedContact.name.charAt(0)}
              </div>
              <h4 className="font-bold text-gray-900">{selectedContact.name}</h4>
              {selectedContact.company && (
                <p className="text-sm text-gray-500">{selectedContact.company}</p>
              )}
            </div>
            <div className="space-y-2 text-sm">
              {selectedContact.phone && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Phone size={14} className="text-gray-400" />
                  <a href={`tel:${selectedContact.phone}`} className="hover:text-blue-600">{selectedContact.phone}</a>
                </div>
              )}
              {selectedContact.email && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Mail size={14} className="text-gray-400" />
                  <a href={`mailto:${selectedContact.email}`} className="hover:text-blue-600 truncate">{selectedContact.email}</a>
                </div>
              )}
              {selectedContact.address && (
                <div className="flex items-start gap-2 text-gray-600">
                  <MapPin size={14} className="text-gray-400 mt-0.5" />
                  <span className="text-xs">{selectedContact.address}</span>
                </div>
              )}
            </div>
            {selectedContact.notes && (
              <div className="mt-3 pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-500 font-medium mb-1">Notes</p>
                <p className="text-xs text-gray-600">{selectedContact.notes}</p>
              </div>
            )}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => openEditModal(selectedContact)}
                className="flex-1 btn-secondary text-xs py-1.5"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Jobs */}
          {selectedContact.jobs && selectedContact.jobs.length > 0 && (
            <div className="card p-4">
              <h4 className="font-medium text-gray-900 mb-3 text-sm">Jobs ({selectedContact.jobs.length})</h4>
              <div className="space-y-2">
                {selectedContact.jobs.map(job => (
                  <div key={job.id} className="text-xs border border-gray-100 rounded p-2">
                    <p className="font-medium text-gray-900">{job.title}</p>
                    <p className="text-gray-500 capitalize">{job.status.replace('_', ' ')} · {formatCurrency(job.total_value)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Comms */}
          {selectedContact.communications && selectedContact.communications.length > 0 && (
            <div className="card p-4">
              <h4 className="font-medium text-gray-900 mb-3 text-sm">Recent Messages</h4>
              <div className="space-y-2">
                {selectedContact.communications.slice(0, 5).map(comm => (
                  <div key={comm.id} className="text-xs">
                    <div className="flex items-center gap-1 text-gray-400 mb-0.5">
                      <span className="capitalize font-medium text-gray-600">{comm.channel}</span>
                      <span>·</span>
                      <span>{comm.direction}</span>
                      <span>·</span>
                      <span>{new Date(comm.timestamp).toLocaleDateString('en-GB')}</span>
                    </div>
                    <p className="text-gray-700 line-clamp-2">{comm.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editContact ? 'Edit Contact' : 'Add Contact'}</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={20} className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="label">Full Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="label">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  className="input-field"
                  placeholder="Full address"
                />
              </div>
              <div>
                <label className="label">Company</label>
                <input
                  type="text"
                  value={form.company}
                  onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">Tags (comma separated)</label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                  className="input-field"
                  placeholder="VIP, Commercial, Repeat"
                />
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="input-field"
                  rows={3}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : editContact ? 'Save Changes' : 'Add Contact'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
