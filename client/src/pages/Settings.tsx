import { useState } from 'react'
import axios from 'axios'
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  Smartphone,
  MessageSquare,
  Facebook,
  Server,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
} from 'lucide-react'

interface IntegrationConfig {
  name: string
  description: string
  icon: typeof Smartphone
  iconColor: string
  fields: { key: string; label: string; type?: string; placeholder?: string }[]
  connected: boolean
}

export default function Settings() {
  const [companyForm, setCompanyForm] = useState({
    name: 'Bayline Carpentry',
    address: 'West Midlands, UK',
    phone: '0121 000 0000',
    email: 'info@baylinecarpentry.co.uk',
    website: 'www.baylinecarpentry.co.uk',
    vatNumber: 'GB 000 0000 00',
  })
  const [saved, setSaved] = useState(false)

  const [twilioConfig, setTwilioConfig] = useState({
    accountSid: '',
    authToken: '',
    whatsappNumber: '',
    voiceNumber: '',
    smsNumber: '',
  })

  const [fbConfig, setFbConfig] = useState({
    pageId: '',
    accessToken: '',
    adAccountId: '',
    adsToken: '',
  })

  const [emailConfig, setEmailConfig] = useState({
    smtpHost: '',
    smtpPort: '587',
    smtpUser: '',
    smtpPass: '',
    fromEmail: 'info@baylinecarpentry.co.uk',
    smtpSecure: false,
  })

  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({})
  const [testingIntegration, setTestingIntegration] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({})

  const togglePassword = (key: string) => {
    setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSaveCompany = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const testIntegration = async (type: string) => {
    setTestingIntegration(type)
    try {
      await new Promise(r => setTimeout(r, 1000))
      // Test health endpoint
      const res = await axios.get('/api/health')
      if (res.data.status === 'ok') {
        setTestResults(prev => ({ ...prev, [type]: { ok: true, message: 'Server connection OK. API credentials will be tested on first send.' } }))
      }
    } catch {
      setTestResults(prev => ({ ...prev, [type]: { ok: false, message: 'Could not connect to server' } }))
    } finally {
      setTestingIntegration(null)
    }
  }

  const integrations: IntegrationConfig[] = [
    {
      name: 'Twilio',
      description: 'WhatsApp, SMS & Voice Calls via Twilio',
      icon: Smartphone,
      iconColor: 'text-red-600',
      fields: [
        { key: 'accountSid', label: 'Account SID', placeholder: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
        { key: 'authToken', label: 'Auth Token', type: 'password', placeholder: 'Your auth token' },
        { key: 'whatsappNumber', label: 'WhatsApp Number', placeholder: '+14155238886' },
        { key: 'voiceNumber', label: 'Voice Number', placeholder: '+441234567890' },
        { key: 'smsNumber', label: 'SMS Number', placeholder: '+441234567890' },
      ],
      connected: !!(twilioConfig.accountSid && twilioConfig.authToken),
    },
    {
      name: 'Facebook Messenger',
      description: 'Reply to Messenger conversations from leads',
      icon: MessageSquare,
      iconColor: 'text-blue-700',
      fields: [
        { key: 'pageId', label: 'Page ID', placeholder: 'Your Facebook Page ID' },
        { key: 'accessToken', label: 'Page Access Token', type: 'password', placeholder: 'Your access token' },
      ],
      connected: !!(fbConfig.pageId && fbConfig.accessToken),
    },
    {
      name: 'Facebook Ads',
      description: 'Auto-import leads from Facebook Ad campaigns',
      icon: Facebook,
      iconColor: 'text-blue-600',
      fields: [
        { key: 'adAccountId', label: 'Ad Account ID', placeholder: 'act_xxxxxxxxxxxxxxxx' },
        { key: 'adsToken', label: 'Access Token', type: 'password', placeholder: 'Your ads access token' },
      ],
      connected: !!(fbConfig.adAccountId && fbConfig.adsToken),
    },
    {
      name: 'Email (SMTP)',
      description: 'Send emails via your SMTP server or SendGrid',
      icon: Mail,
      iconColor: 'text-blue-500',
      fields: [
        { key: 'smtpHost', label: 'SMTP Host', placeholder: 'smtp.gmail.com' },
        { key: 'smtpPort', label: 'SMTP Port', placeholder: '587' },
        { key: 'smtpUser', label: 'SMTP Username', placeholder: 'your@email.com' },
        { key: 'smtpPass', label: 'SMTP Password', type: 'password', placeholder: 'Your password or app key' },
        { key: 'fromEmail', label: 'From Email', placeholder: 'info@baylinecarpentry.co.uk' },
      ],
      connected: !!(emailConfig.smtpHost && emailConfig.smtpUser),
    },
  ]

  const getFieldValue = (integrationName: string, fieldKey: string): string => {
    if (integrationName === 'Twilio') return (twilioConfig as unknown as Record<string, string>)[fieldKey] || ''
    if (integrationName === 'Email (SMTP)') return (emailConfig as unknown as Record<string, string>)[fieldKey] || ''
    if (integrationName === 'Facebook Messenger' || integrationName === 'Facebook Ads') return (fbConfig as unknown as Record<string, string>)[fieldKey] || ''
    return ''
  }

  const setFieldValue = (integrationName: string, fieldKey: string, value: string) => {
    if (integrationName === 'Twilio') setTwilioConfig(prev => ({ ...prev, [fieldKey]: value }))
    else if (integrationName === 'Email (SMTP)') setEmailConfig(prev => ({ ...prev, [fieldKey]: value }))
    else if (integrationName === 'Facebook Messenger' || integrationName === 'Facebook Ads') setFbConfig(prev => ({ ...prev, [fieldKey]: value }))
  }

  return (
    <div className="p-6 max-w-4xl space-y-6">
      {/* Company Details */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
            <Building2 size={20} className="text-blue-600" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">Company Details</h2>
            <p className="text-xs text-gray-500">Your business information shown on quotes</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Company Name</label>
            <div className="relative">
              <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={companyForm.name}
                onChange={e => setCompanyForm(f => ({ ...f, name: e.target.value }))}
                className="input-field pl-9"
              />
            </div>
          </div>
          <div>
            <label className="label">Phone</label>
            <div className="relative">
              <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={companyForm.phone}
                onChange={e => setCompanyForm(f => ({ ...f, phone: e.target.value }))}
                className="input-field pl-9"
              />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                value={companyForm.email}
                onChange={e => setCompanyForm(f => ({ ...f, email: e.target.value }))}
                className="input-field pl-9"
              />
            </div>
          </div>
          <div>
            <label className="label">VAT Number</label>
            <input
              type="text"
              value={companyForm.vatNumber}
              onChange={e => setCompanyForm(f => ({ ...f, vatNumber: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <label className="label">Address</label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={companyForm.address}
                onChange={e => setCompanyForm(f => ({ ...f, address: e.target.value }))}
                className="input-field pl-9"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <button onClick={handleSaveCompany} className="btn-primary">
            {saved ? <CheckCircle size={15} /> : <Save size={15} />}
            {saved ? 'Saved!' : 'Save Details'}
          </button>
        </div>
      </div>

      {/* API Integrations */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Server size={18} className="text-gray-700" />
          <h2 className="font-bold text-gray-900 text-lg">API Integrations</h2>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Configure real API credentials to enable multi-channel messaging. Without credentials, the system runs in mock mode.
        </p>

        <div className="space-y-4">
          {integrations.map(integration => {
            const testResult = testResults[integration.name]
            return (
              <div key={integration.name} className="card p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center">
                      <integration.icon size={20} className={integration.iconColor} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{integration.name}</h3>
                      <p className="text-xs text-gray-500">{integration.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {integration.connected ? (
                      <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
                        <CheckCircle size={12} /> Connected
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-yellow-700 bg-yellow-50 px-2.5 py-1 rounded-full border border-yellow-200">
                        <XCircle size={12} /> Mock Mode
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                  {integration.fields.map(field => (
                    <div key={field.key}>
                      <label className="label">{field.label}</label>
                      <div className="relative">
                        <input
                          type={field.type === 'password' && !showPasswords[`${integration.name}_${field.key}`] ? 'password' : 'text'}
                          value={getFieldValue(integration.name, field.key)}
                          onChange={e => setFieldValue(integration.name, field.key, e.target.value)}
                          className="input-field pr-9"
                          placeholder={field.placeholder}
                        />
                        {field.type === 'password' && (
                          <button
                            type="button"
                            onClick={() => togglePassword(`${integration.name}_${field.key}`)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPasswords[`${integration.name}_${field.key}`] ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {testResult && (
                  <div className={`mb-3 px-3 py-2 rounded-lg text-xs flex items-center gap-2 ${testResult.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {testResult.ok ? <CheckCircle size={14} /> : <XCircle size={14} />}
                    {testResult.message}
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => testIntegration(integration.name)}
                    disabled={testingIntegration === integration.name}
                    className="btn-secondary text-xs"
                  >
                    {testingIntegration === integration.name ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : (
                      <RefreshCw size={13} />
                    )}
                    Test Connection
                  </button>
                  <button className="btn-primary text-xs">
                    <Save size={13} />
                    Save Config
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="card p-5">
        <h2 className="font-bold text-gray-900 mb-4">Notification Preferences</h2>
        <div className="space-y-3">
          {[
            { label: 'New lead received', desc: 'Get notified when a new lead is added' },
            { label: 'Quote accepted', desc: 'Alert when a customer accepts a quote' },
            { label: 'Job scheduled', desc: 'Reminder before a scheduled job' },
            { label: 'Inbound message', desc: 'Notification for new WhatsApp/Messenger messages' },
          ].map(pref => (
            <div key={pref.label} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-gray-900">{pref.label}</p>
                <p className="text-xs text-gray-500">{pref.desc}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-10 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Info box */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-1">Getting started with integrations</h3>
        <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
          <li>All channels work in mock mode by default - no credentials needed for testing</li>
          <li>For WhatsApp: Sign up at twilio.com and get a WhatsApp sandbox number</li>
          <li>For Messenger: Create a Facebook App and get a Page Access Token</li>
          <li>For Email: Use Gmail App Password, SendGrid API key, or any SMTP provider</li>
          <li>For Facebook Ads lead sync: Use the Facebook Marketing API</li>
        </ul>
      </div>
    </div>
  )
}
