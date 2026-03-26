import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import {
  Send,
  Plus,
  Smartphone,
  Mail,
  Phone,
  MessageSquare,
  X,
  Circle,
  Search,
} from 'lucide-react'
import { Communication, Lead, Contact } from '../types'

const CHANNELS = [
  { key: 'all', label: 'All', icon: MessageSquare },
  { key: 'whatsapp', label: 'WhatsApp', icon: Smartphone, color: 'text-green-600' },
  { key: 'messenger', label: 'Messenger', icon: MessageSquare, color: 'text-blue-600' },
  { key: 'email', label: 'Email', icon: Mail, color: 'text-blue-500' },
  { key: 'sms', label: 'SMS', icon: Smartphone, color: 'text-gray-600' },
  { key: 'phone', label: 'Phone', icon: Phone, color: 'text-gray-600' },
]

const CHANNEL_COLORS: Record<string, string> = {
  whatsapp: 'text-green-600 bg-green-50',
  email: 'text-blue-600 bg-blue-50',
  messenger: 'text-blue-800 bg-blue-50',
  sms: 'text-gray-600 bg-gray-50',
  phone: 'text-gray-600 bg-gray-50',
  voice: 'text-gray-600 bg-gray-50',
}

const STATUS_COLORS: Record<string, string> = {
  sent: 'text-gray-400',
  delivered: 'text-blue-400',
  read: 'text-blue-600',
  failed: 'text-red-500',
}

function formatTime(ts: string): string {
  const d = new Date(ts)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  if (diffDays < 1) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  if (diffDays < 7) return d.toLocaleDateString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

interface ConversationGroup {
  key: string
  name: string
  lead_id?: string
  contact_id?: string
  last_message: string
  last_timestamp: string
  channel: string
  messages: Communication[]
  unread: boolean
}

export default function Communications() {
  const [communications, setCommunications] = useState<Communication[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [channelFilter, setChannelFilter] = useState('all')
  const [selectedConv, setSelectedConv] = useState<ConversationGroup | null>(null)
  const [composeChannel, setComposeChannel] = useState('whatsapp')
  const [composeMessage, setComposeMessage] = useState('')
  const [composeSubject, setComposeSubject] = useState('')
  const [sending, setSending] = useState(false)
  const [showNewOutreach, setShowNewOutreach] = useState(false)
  const [outreachLeadId, setOutreachLeadId] = useState('')
  const [outreachContactId, setOutreachContactId] = useState('')
  const [outreachChannel, setOutreachChannel] = useState('whatsapp')
  const [outreachMessage, setOutreachMessage] = useState('')
  const [search, setSearch] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const fetchData = () => {
    setLoading(true)
    Promise.all([
      axios.get<Communication[]>('/api/communications'),
      axios.get<Lead[]>('/api/leads'),
      axios.get<Contact[]>('/api/contacts'),
    ]).then(([commsRes, leadsRes, contactsRes]) => {
      setCommunications(commsRes.data)
      setLeads(leadsRes.data)
      setContacts(contactsRes.data)
    }).catch(err => console.error(err))
    .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [selectedConv])

  // Group communications into conversations
  const conversations: ConversationGroup[] = (() => {
    const groups: Record<string, ConversationGroup> = {}

    communications.forEach(comm => {
      const key = comm.lead_id ? `lead_${comm.lead_id}` : `contact_${comm.contact_id}`
      const name = comm.lead_name || comm.contact_name || 'Unknown'

      if (!groups[key]) {
        groups[key] = {
          key,
          name,
          lead_id: comm.lead_id,
          contact_id: comm.contact_id,
          last_message: comm.message,
          last_timestamp: comm.timestamp,
          channel: comm.channel,
          messages: [],
          unread: false,
        }
      }

      groups[key].messages.push(comm)

      if (new Date(comm.timestamp) > new Date(groups[key].last_timestamp)) {
        groups[key].last_timestamp = comm.timestamp
        groups[key].last_message = comm.message
        groups[key].channel = comm.channel
      }

      if (comm.direction === 'inbound' && comm.status !== 'read') {
        groups[key].unread = true
      }
    })

    return Object.values(groups)
      .sort((a, b) => new Date(b.last_timestamp).getTime() - new Date(a.last_timestamp).getTime())
  })()

  const filteredConversations = conversations.filter(conv => {
    const matchChannel = channelFilter === 'all' || conv.messages.some(m => m.channel === channelFilter)
    const matchSearch = !search || conv.name.toLowerCase().includes(search.toLowerCase())
    return matchChannel && matchSearch
  })

  const handleSend = async () => {
    if (!selectedConv || !composeMessage.trim()) return
    setSending(true)
    try {
      await axios.post('/api/communications/send', {
        lead_id: selectedConv.lead_id || null,
        contact_id: selectedConv.contact_id || null,
        channel: composeChannel,
        message: composeMessage,
        subject: composeSubject || 'Message from Bayline Carpentry',
      })
      setComposeMessage('')
      setComposeSubject('')
      fetchData()
    } catch (err) {
      console.error(err)
      alert('Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const handleNewOutreach = async () => {
    if (!outreachMessage.trim()) return alert('Message is required')
    if (!outreachLeadId && !outreachContactId) return alert('Select a recipient')
    setSending(true)
    try {
      await axios.post('/api/communications/send', {
        lead_id: outreachLeadId || null,
        contact_id: outreachContactId || null,
        channel: outreachChannel,
        message: outreachMessage,
      })
      setShowNewOutreach(false)
      setOutreachLeadId('')
      setOutreachContactId('')
      setOutreachMessage('')
      fetchData()
    } catch (err) {
      console.error(err)
    } finally {
      setSending(false)
    }
  }

  const ChannelIcon = ({ channel, className = '' }: { channel: string; className?: string }) => {
    switch (channel) {
      case 'whatsapp': return <Smartphone size={14} className={`text-green-600 ${className}`} />
      case 'email': return <Mail size={14} className={`text-blue-500 ${className}`} />
      case 'messenger': return <MessageSquare size={14} className={`text-blue-800 ${className}`} />
      case 'sms': return <Smartphone size={14} className={`text-gray-600 ${className}`} />
      case 'phone': case 'voice': return <Phone size={14} className={`text-gray-600 ${className}`} />
      default: return <MessageSquare size={14} className={`text-gray-400 ${className}`} />
    }
  }

  const convMessages = selectedConv
    ? selectedConv.messages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    : []

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-200 bg-white flex-shrink-0">
        <div className="flex gap-1 overflow-x-auto pb-1">
          {CHANNELS.map(ch => (
            <button
              key={ch.key}
              onClick={() => setChannelFilter(ch.key)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                channelFilter === ch.key
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <ch.icon size={14} />
              {ch.label}
            </button>
          ))}
        </div>
        <button onClick={() => setShowNewOutreach(true)} className="btn-primary ml-auto flex-shrink-0">
          <Plus size={15} />
          New Outreach
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Conversation list */}
        <div className="w-72 flex-shrink-0 border-r border-gray-200 flex flex-col bg-white">
          <div className="p-3 border-b border-gray-100">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="input-field pl-8 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-4 text-center text-gray-400 text-sm">No conversations yet</div>
            ) : (
              filteredConversations.map(conv => (
                <button
                  key={conv.key}
                  onClick={() => setSelectedConv(conv)}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 transition-colors ${
                    selectedConv?.key === conv.key ? 'bg-blue-50 border-l-2 border-l-blue-600' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-700 flex-shrink-0">
                        {conv.name.charAt(0)}
                      </div>
                      <span className="text-sm font-medium text-gray-900 truncate">{conv.name}</span>
                      {conv.unread && (
                        <Circle size={7} className="fill-blue-600 text-blue-600 flex-shrink-0" />
                      )}
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0 ml-1">{formatTime(conv.last_timestamp)}</span>
                  </div>
                  <div className="flex items-center gap-1 pl-9">
                    <ChannelIcon channel={conv.channel} />
                    <p className="text-xs text-gray-500 truncate">{conv.last_message}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Message thread */}
        <div className="flex-1 flex flex-col bg-gray-50">
          {selectedConv ? (
            <>
              {/* Thread header */}
              <div className="px-5 py-3 bg-white border-b border-gray-200 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium text-sm">
                  {selectedConv.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{selectedConv.name}</p>
                  <div className="flex items-center gap-1">
                    <ChannelIcon channel={selectedConv.channel} />
                    <p className="text-xs text-gray-500 capitalize">{selectedConv.channel}</p>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {convMessages.map(msg => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                        msg.direction === 'outbound'
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-white text-gray-900 shadow-sm border border-gray-100 rounded-bl-none'
                      }`}
                    >
                      <p className="leading-relaxed">{msg.message}</p>
                      <div className={`flex items-center gap-1 mt-1 ${msg.direction === 'outbound' ? 'justify-end' : ''}`}>
                        <span className={`text-xs ${msg.direction === 'outbound' ? 'text-blue-200' : 'text-gray-400'}`}>
                          {formatTime(msg.timestamp)}
                        </span>
                        {msg.direction === 'outbound' && (
                          <span className={`text-xs ${STATUS_COLORS[msg.status]}`}>
                            ·&nbsp;{msg.status}
                          </span>
                        )}
                        <span className={`ml-1 ${CHANNEL_COLORS[msg.channel] || ''} rounded px-1 text-xs`}>
                          {msg.channel}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Compose */}
              <div className="p-4 bg-white border-t border-gray-200">
                {composeChannel === 'email' && (
                  <input
                    type="text"
                    placeholder="Subject line..."
                    value={composeSubject}
                    onChange={e => setComposeSubject(e.target.value)}
                    className="input-field mb-2 text-sm"
                  />
                )}
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <textarea
                      placeholder={`Type a message via ${composeChannel}...`}
                      value={composeMessage}
                      onChange={e => setComposeMessage(e.target.value)}
                      className="input-field resize-none text-sm"
                      rows={2}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          handleSend()
                        }
                      }}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <select
                      value={composeChannel}
                      onChange={e => setComposeChannel(e.target.value)}
                      className="input-field py-1 text-xs w-28"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="email">Email</option>
                      <option value="messenger">Messenger</option>
                      <option value="sms">SMS</option>
                    </select>
                    <button
                      onClick={handleSend}
                      disabled={sending || !composeMessage.trim()}
                      className="btn-primary py-1.5"
                    >
                      <Send size={15} />
                      {sending ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center p-8">
              <div>
                <MessageSquare size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 font-medium">Select a conversation</p>
                <p className="text-gray-400 text-sm mt-1">Choose from the list on the left</p>
                <button onClick={() => setShowNewOutreach(true)} className="btn-primary mt-4">
                  <Plus size={15} />
                  Start New Outreach
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Integration status */}
        <div className="w-56 flex-shrink-0 border-l border-gray-200 bg-white p-4 hidden xl:block overflow-y-auto">
          <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3">Channel Status</h3>
          <div className="space-y-3">
            {[
              { name: 'WhatsApp', key: 'TWILIO_ACCOUNT_SID', icon: Smartphone, color: 'text-green-600' },
              { name: 'SMS', key: 'TWILIO_ACCOUNT_SID', icon: Smartphone, color: 'text-gray-600' },
              { name: 'Messenger', key: 'FB_PAGE_ACCESS_TOKEN', icon: MessageSquare, color: 'text-blue-700' },
              { name: 'Email', key: 'SMTP_HOST', icon: Mail, color: 'text-blue-500' },
              { name: 'Voice', key: 'TWILIO_VOICE_NUMBER', icon: Phone, color: 'text-purple-600' },
            ].map(ch => (
              <div key={ch.name} className="flex items-center gap-2">
                <ch.icon size={14} className={ch.color} />
                <span className="text-xs text-gray-600 flex-1">{ch.name}</span>
                <span className="text-xs px-1.5 py-0.5 rounded-full bg-yellow-50 text-yellow-700 border border-yellow-200">
                  Mock
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-4">Configure real credentials in Settings</p>
        </div>
      </div>

      {/* New Outreach Modal */}
      {showNewOutreach && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">New Outreach</h2>
              <button onClick={() => setShowNewOutreach(false)}>
                <X size={20} className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="label">Send to Lead</label>
                <select
                  value={outreachLeadId}
                  onChange={e => { setOutreachLeadId(e.target.value); setOutreachContactId('') }}
                  className="input-field"
                >
                  <option value="">Select lead...</option>
                  {leads.map(l => <option key={l.id} value={l.id}>{l.name} ({l.channel})</option>)}
                </select>
              </div>
              <div>
                <label className="label">Or Send to Contact</label>
                <select
                  value={outreachContactId}
                  onChange={e => { setOutreachContactId(e.target.value); setOutreachLeadId('') }}
                  className="input-field"
                >
                  <option value="">Select contact...</option>
                  {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Channel</label>
                <select
                  value={outreachChannel}
                  onChange={e => setOutreachChannel(e.target.value)}
                  className="input-field"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="messenger">Messenger</option>
                  <option value="sms">SMS</option>
                  <option value="voice">Voice Call</option>
                </select>
              </div>
              <div>
                <label className="label">Message</label>
                <textarea
                  value={outreachMessage}
                  onChange={e => setOutreachMessage(e.target.value)}
                  className="input-field"
                  rows={4}
                  placeholder="Type your outreach message..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setShowNewOutreach(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleNewOutreach} disabled={sending} className="btn-primary">
                <Send size={15} />
                {sending ? 'Sending...' : 'Send Outreach'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
