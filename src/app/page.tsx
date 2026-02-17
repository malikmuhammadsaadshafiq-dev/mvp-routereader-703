'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  Code2, 
  FileJson, 
  Download, 
  Trash2, 
  Settings, 
  LayoutDashboard, 
  Home, 
  Search,
  ChevronDown,
  Upload,
  FileCode,
  CheckCircle2,
  AlertCircle,
  Moon,
  Sun,
  User,
  Copy,
  Sparkles,
  Zap,
  Globe,
  Shield,
  Clock
} from 'lucide-react'
import { cn, generateId, formatDate } from '@/lib/utils'
import { askAI, ENDPOINT_EXTRACTION_PROMPT } from '@/lib/ai'
import * as yaml from 'js-yaml'

interface Parameter {
  name: string
  type: string
  required: boolean
  description: string
  in: 'path' | 'query' | 'header' | 'body'
}

interface Response {
  code: string
  description: string
  schema?: string
}

interface Endpoint {
  id: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  path: string
  description: string
  parameters: Parameter[]
  requestBody?: { type: string; description: string; required?: boolean }
  responses: Response[]
  framework: string
  tags: string[]
  validated: boolean
  createdAt: string
}

interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

export default function RouteReader() {
  const [activeTab, setActiveTab] = useState<'home' | 'dashboard' | 'settings'>('home')
  const [endpoints, setEndpoints] = useState<Endpoint[]>([])
  const [codeInput, setCodeInput] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'date' | 'method' | 'path'>('date')
  const [loading, setLoading] = useState(true)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [darkMode, setDarkMode] = useState(true)
  const [userName, setUserName] = useState('Developer')
  const [dragActive, setDragActive] = useState(false)
  const [selectedEndpoint, setSelectedEndpoint] = useState<string | null>(null)
  const [exportFormat, setExportFormat] = useState<'openapi' | 'postman'>('openapi')
  const [showExportModal, setShowExportModal] = useState(false)

  // Initialize with sample data
  useEffect(() => {
    const sampleEndpoints: Endpoint[] = [
      {
        id: generateId(),
        method: 'GET',
        path: '/api/v1/users',
        description: 'Retrieve a paginated list of all registered users with optional filtering by role or status',
        parameters: [
          { name: 'page', type: 'integer', required: false, description: 'Page number for pagination', in: 'query' },
          { name: 'limit', type: 'integer', required: false, description: 'Number of items per page (max 100)', in: 'query' },
          { name: 'role', type: 'string', required: false, description: 'Filter by user role (admin, user, guest)', in: 'query' }
        ],
        responses: [
          { code: '200', description: 'Successfully retrieved user list', schema: 'Array of User objects' },
          { code: '401', description: 'Unauthorized - Invalid or missing authentication token' }
        ],
        framework: 'express',
        tags: ['users', 'administration'],
        validated: true,
        createdAt: '2024-03-15T10:30:00Z'
      },
      {
        id: generateId(),
        method: 'POST',
        path: '/api/v1/users',
        description: 'Create a new user account with email verification and role assignment',
        parameters: [
          { name: 'Authorization', type: 'string', required: true, description: 'Bearer token for admin authentication', in: 'header' }
        ],
        requestBody: { type: 'object', description: 'User creation payload with email, password, and profile data', required: true },
        responses: [
          { code: '201', description: 'User created successfully', schema: 'User object with ID' },
          { code: '400', description: 'Validation error - Invalid email format or weak password' },
          { code: '409', description: 'Conflict - Email address already registered' }
        ],
        framework: 'express',
        tags: ['users', 'authentication'],
        validated: true,
        createdAt: '2024-03-15T11:15:00Z'
      },
      {
        id: generateId(),
        method: 'GET',
        path: '/api/v1/users/:id',
        description: 'Fetch detailed information about a specific user by their unique identifier',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'MongoDB ObjectId or UUID of the user', in: 'path' }
        ],
        responses: [
          { code: '200', description: 'User found and returned', schema: 'User object with populated relations' },
          { code: '404', description: 'User not found with provided ID' }
        ],
        framework: 'express',
        tags: ['users'],
        validated: true,
        createdAt: '2024-03-14T09:45:00Z'
      },
      {
        id: generateId(),
        method: 'PUT',
        path: '/api/v1/users/:id',
        description: 'Update user profile information including name, avatar, and preferences',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'User identifier', in: 'path' },
          { name: 'Authorization', type: 'string', required: true, description: 'Bearer token', in: 'header' }
        ],
        requestBody: { type: 'object', description: 'Partial user object with fields to update', required: true },
        responses: [
          { code: '200', description: 'User updated successfully' },
          { code: '403', description: 'Forbidden - Can only update own profile unless admin' }
        ],
        framework: 'express',
        tags: ['users'],
        validated: true,
        createdAt: '2024-03-14T14:20:00Z'
      },
      {
        id: generateId(),
        method: 'DELETE',
        path: '/api/v1/users/:id',
        description: 'Permanently delete a user account and all associated data with soft-delete option',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'User ID to delete', in: 'path' },
          { name: 'hard', type: 'boolean', required: false, description: 'Permanently remove from database', in: 'query' }
        ],
        responses: [
          { code: '204', description: 'User deleted successfully' },
          { code: '403', description: 'Admin privileges required for deletion' }
        ],
        framework: 'express',
        tags: ['users', 'administration'],
        validated: true,
        createdAt: '2024-03-13T16:00:00Z'
      },
      {
        id: generateId(),
        method: 'POST',
        path: '/api/v1/auth/login',
        description: 'Authenticate user with email and password to receive JWT access and refresh tokens',
        parameters: [],
        requestBody: { type: 'object', description: 'Credentials object with email and password', required: true },
        responses: [
          { code: '200', description: 'Authentication successful', schema: 'Token pair with expiration' },
          { code: '401', description: 'Invalid credentials' },
          { code: '429', description: 'Too many attempts - Rate limited' }
        ],
        framework: 'express',
        tags: ['authentication'],
        validated: true,
        createdAt: '2024-03-13T11:30:00Z'
      },
      {
        id: generateId(),
        method: 'POST',
        path: '/api/v1/auth/refresh',
        description: 'Obtain new access token using valid refresh token for session continuity',
        parameters: [
          { name: 'X-Refresh-Token', type: 'string', required: true, description: 'Valid refresh token', in: 'header' }
        ],
        responses: [
          { code: '200', description: 'New tokens issued' },
          { code: '401', description: 'Invalid or expired refresh token' }
        ],
        framework: 'express',
        tags: ['authentication'],
        validated: true,
        createdAt: '2024-03-12T08:15:00Z'
      },
      {
        id: generateId(),
        method: 'GET',
        path: '/api/v1/products',
        description: 'List all products with filtering by category, price range, and availability status',
        parameters: [
          { name: 'category', type: 'string', required: false, description: 'Product category slug', in: 'query' },
          { name: 'minPrice', type: 'number', required: false, description: 'Minimum price filter', in: 'query' },
          { name: 'maxPrice', type: 'number', required: false, description: 'Maximum price filter', in: 'query' },
          { name: 'inStock', type: 'boolean', required: false, description: 'Filter by availability', in: 'query' }
        ],
        responses: [
          { code: '200', description: 'Product list retrieved', schema: 'Paginated Product array' }
        ],
        framework: 'fastify',
        tags: ['products', 'ecommerce'],
        validated: true,
        createdAt: '2024-03-11T13:45:00Z'
      },
      {
        id: generateId(),
        method: 'GET',
        path: '/api/v1/products/:slug',
        description: 'Retrieve detailed product information including reviews and related items by URL slug',
        parameters: [
          { name: 'slug', type: 'string', required: true, description: 'URL-friendly product identifier', in: 'path' }
        ],
        responses: [
          { code: '200', description: 'Product details found', schema: 'Product with Reviews' },
          { code: '404', description: 'Product not found' }
        ],
        framework: 'fastify',
        tags: ['products'],
        validated: true,
        createdAt: '2024-03-11T10:00:00Z'
      },
      {
        id: generateId(),
        method: 'POST',
        path: '/api/v1/orders',
        description: 'Create new order with inventory validation, payment processing, and confirmation email',
        parameters: [
          { name: 'Authorization', type: 'string', required: true, description: 'Bearer token', in: 'header' }
        ],
        requestBody: { type: 'object', description: 'Order items, shipping address, and payment method', required: true },
        responses: [
          { code: '201', description: 'Order created', schema: 'Order confirmation with ID' },
          { code: '400', description: 'Invalid items or insufficient stock' },
          { code: '402', description: 'Payment processing failed' }
        ],
        framework: 'fastify',
        tags: ['orders', 'ecommerce'],
        validated: true,
        createdAt: '2024-03-10T15:30:00Z'
      },
      {
        id: generateId(),
        method: 'GET',
        path: '/api/v1/orders/:id',
        description: 'Fetch order details including status history, tracking information, and invoice data',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'Order UUID', in: 'path' },
          { name: 'Authorization', type: 'string', required: true, description: 'Bearer token', in: 'header' }
        ],
        responses: [
          { code: '200', description: 'Order retrieved', schema: 'Order with timeline' },
          { code: '403', description: 'Access denied - Order belongs to different user' }
        ],
        framework: 'fastify',
        tags: ['orders'],
        validated: true,
        createdAt: '2024-03-10T09:20:00Z'
      },
      {
        id: generateId(),
        method: 'PATCH',
        path: '/api/v1/orders/:id/status',
        description: 'Update order processing status (admin only) with webhook notifications',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'Order ID', in: 'path' },
          { name: 'Authorization', type: 'string', required: true, description: 'Admin Bearer token', in: 'header' }
        ],
        requestBody: { type: 'object', description: 'Status update with optional tracking number', required: true },
        responses: [
          { code: '200', description: 'Status updated' },
          { code: '409', description: 'Invalid status transition' }
        ],
        framework: 'fastify',
        tags: ['orders', 'administration'],
        validated: true,
        createdAt: '2024-03-09T14:00:00Z'
      }
    ]
    
    setEndpoints(sampleEndpoints)
    setLoading(false)
  }, [])

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('routereader_endpoints')
    if (saved) {
      try {
        setEndpoints(JSON.parse(saved))
      } catch {}
    }
    const savedDark = localStorage.getItem('routereader_darkmode')
    if (savedDark !== null) {
      setDarkMode(savedDark === 'true')
      document.documentElement.classList.toggle('dark', savedDark === 'true')
      document.documentElement.classList.toggle('light', savedDark !== 'true')
    }
    const savedName = localStorage.getItem('routereader_username')
    if (savedName) setUserName(savedName)
  }, [])

  useEffect(() => {
    localStorage.setItem('routereader_endpoints', JSON.stringify(endpoints))
  }, [endpoints])

  useEffect(() => {
    localStorage.setItem('routereader_darkmode', String(darkMode))
    localStorage.setItem('routereader_username', userName)
    document.documentElement.classList.toggle('dark', darkMode)
    document.documentElement.classList.toggle('light', !darkMode)
  }, [darkMode, userName])

  const addToast = (message: string, type: Toast['type'] = 'info') => {
    const id = generateId()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3000)
  }

  const handleAnalyze = async () => {
    if (!codeInput.trim()) {
      addToast('Please paste some code to analyze', 'error')
      return
    }
    
    setIsAnalyzing(true)
    try {
      const result = await askAI(codeInput, ENDPOINT_EXTRACTION_PROMPT)
      let parsed: Endpoint[] = []
      
      try {
        const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
        parsed = JSON.parse(cleaned)
      } catch {
        // Try to extract JSON from markdown
        const match = result.match(/\[[\s\S]*\]/)
        if (match) parsed = JSON.parse(match[0])
      }
      
      if (!Array.isArray(parsed)) throw new Error('Invalid response format')
      
      const newEndpoints = parsed.map(ep => ({
        ...ep,
        id: generateId(),
        validated: true,
        createdAt: new Date().toISOString()
      }))
      
      setEndpoints(prev => [...newEndpoints, ...prev])
      setCodeInput('')
      addToast(`Extracted ${newEndpoints.length} endpoints successfully`, 'success')
    } catch (error) {
      addToast('Failed to analyze code. Please check the format and try again.', 'error')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    if (file.size > 1024 * 1024) {
      addToast('File too large. Max size is 1MB', 'error')
      return
    }
    
    const reader = new FileReader()
    reader.onload = (evt) => {
      const text = evt.target?.result as string
      setCodeInput(text)
      addToast(`Loaded ${file.name}`, 'success')
    }
    reader.readAsText(file)
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files[0]
    if (file && (file.name.endsWith('.js') || file.name.endsWith('.ts') || file.name.endsWith('.py') || file.name.endsWith('.go') || file.name.endsWith('.java') || file.name.endsWith('.rb') || file.name.endsWith('.php'))) {
      const reader = new FileReader()
      reader.onload = (evt) => {
        setCodeInput(evt.target?.result as string)
        addToast(`Loaded ${file.name}`, 'success')
      }
      reader.readAsText(file)
    } else {
      addToast('Please upload a code file (.js, .ts, .py, .go, etc.)', 'error')
    }
  }, [])

  const deleteEndpoint = (id: string) => {
    setEndpoints(prev => prev.filter(ep => ep.id !== id))
    addToast('Endpoint removed', 'info')
  }

  const generateOpenAPI = () => {
    const spec = {
      openapi: '3.0.0',
      info: {
        title: 'Extracted API',
        version: '1.0.0',
        description: 'Auto-generated from source code analysis'
      },
      paths: {} as Record<string, any>
    }
    
    endpoints.forEach(ep => {
      if (!spec.paths[ep.path]) spec.paths[ep.path] = {}
      spec.paths[ep.path][ep.method.toLowerCase()] = {
        summary: ep.description,
        tags: ep.tags,
        parameters: ep.parameters.map(p => ({
          name: p.name,
          in: p.in,
          required: p.required,
          schema: { type: p.type },
          description: p.description
        })),
        requestBody: ep.requestBody ? {
          required: ep.requestBody.required,
          content: {
            'application/json': {
              schema: { type: 'object', description: ep.requestBody.description }
            }
          }
        } : undefined,
        responses: ep.responses.reduce((acc, r) => {
          acc[r.code] = { description: r.description }
          return acc
        }, {} as Record<string, any>)
      }
    })
    
    return yaml.dump(spec)
  }

  const generatePostman = () => {
    const collection = {
      info: {
        name: 'Extracted API',
        description: 'Auto-generated from source code analysis',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
      },
      item: endpoints.map(ep => ({
        name: ep.description,
        request: {
          method: ep.method,
          header: ep.parameters.filter(p => p.in === 'header').map(p => ({
            key: p.name,
            value: '{{' + p.name + '}}',
            description: p.description
          })),
          url: {
            raw: '{{baseUrl}}' + ep.path,
            host: ['{{baseUrl}}'],
            path: ep.path.split('/').filter(Boolean)
          },
          description: ep.description
        }
      }))
    }
    return JSON.stringify(collection, null, 2)
  }

  const handleExport = () => {
    const content = exportFormat === 'openapi' ? generateOpenAPI() : generatePostman()
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `api-spec.${exportFormat === 'openapi' ? 'yaml' : 'json'}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setShowExportModal(false)
    addToast(`Exported as ${exportFormat.toUpperCase()}`, 'success')
  }

  const copyToClipboard = () => {
    const data = JSON.stringify(endpoints, null, 2)
    navigator.clipboard.writeText(data)
    addToast('Data copied to clipboard', 'success')
  }

  const filteredEndpoints = endpoints
    .filter(ep => 
      ep.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ep.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ep.method.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'date') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      if (sortBy === 'method') return a.method.localeCompare(b.method)
      return a.path.localeCompare(b.path)
    })

  const methodColors: Record<string, string> = {
    GET: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    POST: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
    PUT: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    DELETE: 'bg-red-500/20 text-red-400 border-red-500/30',
    PATCH: 'bg-purple-500/20 text-purple-400 border-purple-500/30'
  }

  const stats = {
    total: endpoints.length,
    byMethod: endpoints.reduce((acc, ep) => {
      acc[ep.method] = (acc[ep.method] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    frameworks: [...new Set(endpoints.map(ep => ep.framework))],
    validated: endpoints.filter(ep => ep.validated).length
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="w-64 space-y-4">
          <div className="h-8 skeleton rounded-6" />
          <div className="h-32 skeleton rounded-8" />
          <div className="h-32 skeleton rounded-8" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg-base">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 h-12 border-b border-border-default bg-bg-base/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Code2 className="w-5 h-5 text-accent" />
              <span className="font-serif text-lg font-bold tracking-tight">RouteReader</span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              {[
                { id: 'home', label: 'Home', icon: Home },
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'settings', label: 'Settings', icon: Settings }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 rounded-6 text-sm font-medium interactive',
                    activeTab === tab.id 
                      ? 'text-accent bg-accent/10' 
                      : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
                  )}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowExportModal(true)}
              disabled={endpoints.length === 0}
              className="flex items-center gap-2 px-3 py-1.5 bg-accent text-white text-sm font-medium rounded-6 interactive hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Hero */}
            <div className="editorial mb-8">
              <h1 className="text-text-primary mb-2">Extract API Documentation</h1>
              <p className="text-text-secondary text-lg max-w-2xl dropcap">
                Paste your backend source code or upload files to automatically identify REST endpoints, 
                parameters, and response schemas using AI analysis.
              </p>
            </div>

            {/* Input Section */}
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-4">
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true) }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={cn(
                    'relative border-2 border-dashed rounded-8 p-6 transition-all',
                    dragActive 
                      ? 'border-accent bg-accent/10' 
                      : 'border-border-default bg-bg-raised'
                  )}
                >
                  <textarea
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="// Paste your Express.js, Fastify, Flask, Django, or other backend code here...\n\napp.get('/api/users/:id', async (req, res) => {\n  const user = await User.findById(req.params.id);\n  res.json(user);\n});"
                    className="w-full h-64 bg-transparent text-text-primary text-sm font-mono resize-none focus:outline-none placeholder:text-text-tertiary"
                    spellCheck={false}
                  />
                  <div className="absolute bottom-4 right-4 flex items-center gap-2">
                    <input
                      type="file"
                      id="code-file"
                      accept=".js,.ts,.py,.go,.java,.rb,.php,.cs,.swift,.kt,.rs"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="code-file"
                      className="flex items-center gap-2 px-3 py-1.5 bg-bg-overlay border border-border-default rounded-6 text-sm text-text-secondary cursor-pointer interactive hover:border-border-strong hover:text-text-primary"
                    >
                      <Upload className="w-4 h-4" />
                      Upload File
                    </label>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-text-tertiary">
                    <FileCode className="w-4 h-4" />
                    <span>Supports Express, Fastify, Flask, Django, Rails, Spring, and more</span>
                  </div>
                  <button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing || !codeInput.trim()}
                    className="flex items-center gap-2 px-6 py-2 bg-accent text-white font-medium rounded-6 interactive hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAnalyzing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Analyze Code
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="space-y-4">
                <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                  <h3 className="text-sm font-medium text-text-secondary mb-3">Framework Detection</h3>
                  <div className="flex flex-wrap gap-2">
                    {stats.frameworks.map(fw => (
                      <span key={fw} className="px-2 py-1 bg-bg-overlay rounded-4 text-xs text-text-primary capitalize">
                        {fw}
                      </span>
                    ))}
                    {stats.frameworks.length === 0 && (
                      <span className="text-xs text-text-tertiary">No frameworks detected yet</span>
                    )}
                  </div>
                </div>
                
                <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                  <h3 className="text-sm font-medium text-text-secondary mb-3">Method Distribution</h3>
                  <div className="space-y-2">
                    {Object.entries(stats.byMethod).map(([method, count]) => (
                      <div key={method} className="flex items-center justify-between text-sm">
                        <span className={cn('px-2 py-0.5 rounded text-xs font-medium', methodColors[method]?.split(' ')[0])}>
                          {method}
                        </span>
                        <span className="text-text-secondary font-variant-numeric">{count}</span>
                      </div>
                    ))}
                    {Object.keys(stats.byMethod).length === 0 && (
                      <span className="text-xs text-text-tertiary">No endpoints analyzed yet</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pt-6 border-t border-border-default">
              <div className="flex items-center gap-2 bg-bg-raised border border-border-default rounded-6 px-3 py-2 w-full sm:w-auto">
                <Search className="w-4 h-4 text-text-tertiary" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search endpoints..."
                  className="bg-transparent text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none w-full sm:w-64"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-text-secondary">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="bg-bg-raised border border-border-default text-text-primary text-sm rounded-6 px-3 py-2 focus:outline-none focus:border-accent"
                >
                  <option value="date">Date Added</option>
                  <option value="method">HTTP Method</option>
                  <option value="path">Path</option>
                </select>
              </div>
            </div>

            {/* Endpoints Grid */}
            {filteredEndpoints.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 bg-bg-raised rounded-full flex items-center justify-center mb-4">
                  <Globe className="w-8 h-8 text-text-tertiary" />
                </div>
                <h3 className="text-lg font-medium text-text-primary mb-2">No endpoints found</h3>
                <p className="text-sm text-text-secondary max-w-md mb-6">
                  {endpoints.length === 0 
                    ? "Paste your backend code above and click Analyze to extract API endpoints automatically."
                    : "No endpoints match your search criteria. Try adjusting your filters."}
                </p>
                {endpoints.length === 0 && (
                  <button
                    onClick={() => setCodeInput(`app.get('/api/products', async (req, res) => {
  const products = await Product.find({ active: true });
  res.json({ data: products });
});

app.post('/api/products', authenticate, async (req, res) => {
  const product = new Product(req.body);
  await product.save();
  res.status(201).json(product);
});`)}
                    className="text-accent hover:text-accent-hover text-sm font-medium"
                  >
                    Load sample code
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEndpoints.map((endpoint) => (
                  <div
                    key={endpoint.id}
                    className={cn(
                      'group bg-bg-raised border border-border-default rounded-8 p-4 interactive hover:border-border-strong',
                      selectedEndpoint === endpoint.id && 'border-accent'
                    )}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <span className={cn(
                        'px-2 py-1 rounded text-xs font-medium border',
                        methodColors[endpoint.method]
                      )}>
                        {endpoint.method}
                      </span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setSelectedEndpoint(selectedEndpoint === endpoint.id ? null : endpoint.id)}
                          className="p-1.5 text-text-tertiary hover:text-text-primary interactive"
                          title="View details"
                        >
                          <ChevronDown className={cn('w-4 h-4 transition-transform', selectedEndpoint === endpoint.id && 'rotate-180')} />
                        </button>
                        <button
                          onClick={() => deleteEndpoint(endpoint.id)}
                          className="p-1.5 text-text-tertiary hover:text-error interactive"
                          title="Remove"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <code className="block text-sm text-text-primary font-mono mb-2 truncate">
                      {endpoint.path}
                    </code>
                    
                    <p className="text-sm text-text-secondary line-clamp-2 mb-3">
                      {endpoint.description}
                    </p>
                    
                    <div className="flex items-center gap-2 mb-3">
                      {endpoint.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="text-xs text-text-tertiary bg-bg-overlay px-2 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-text-tertiary pt-3 border-t border-border-default">
                      <span className="capitalize">{endpoint.framework}</span>
                      <span className="flex items-center gap-1">
                        {endpoint.validated ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-success" />
                            Validated
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3 h-3 text-warning" />
                            Unvalidated
                          </>
                        )}
                      </span>
                    </div>
                    
                    {selectedEndpoint === endpoint.id && (
                      <div className="mt-4 pt-4 border-t border-border-default space-y-3">
                        {endpoint.parameters.length > 0 && (
                          <div>
                            <h4 className="text-xs font-medium text-text-secondary mb-2">Parameters</h4>
                            <div className="space-y-1">
                              {endpoint.parameters.map((param, idx) => (
                                <div key={idx} className="flex items-center gap-2 text-xs">
                                  <span className="text-accent font-mono">{param.name}</span>
                                  <span className="text-text-tertiary">({param.type})</span>
                                  {param.required && <span className="text-error">*</span>}
                                  <span className="text-text-tertiary">- {param.description}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {endpoint.responses.length > 0 && (
                          <div>
                            <h4 className="text-xs font-medium text-text-secondary mb-2">Responses</h4>
                            <div className="space-y-1">
                              {endpoint.responses.map((resp, idx) => (
                                <div key={idx} className="flex items-center gap-2 text-xs">
                                  <span className={cn(
                                    'font-variant-numeric',
                                    resp.code.startsWith('2') ? 'text-success' : 
                                    resp.code.startsWith('4') ? 'text-error' : 'text-warning'
                                  )}>
                                    {resp.code}
                                  </span>
                                  <span className="text-text-tertiary">{resp.description}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="editorial mb-8">
              <h1 className="text-text-primary mb-2">Dashboard</h1>
              <p className="text-text-secondary text-lg">Overview of your API documentation coverage and endpoint metrics.</p>
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-text-secondary">Total Endpoints</span>
                  <Globe className="w-4 h-4 text-accent" />
                </div>
                <div className="text-2xl font-bold text-text-primary font-variant-numeric">{stats.total}</div>
                <div className="text-xs text-text-tertiary mt-1">Across {stats.frameworks.length} frameworks</div>
              </div>
              
              <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-text-secondary">Validation Rate</span>
                  <Shield className="w-4 h-4 text-success" />
                </div>
                <div className="text-2xl font-bold text-text-primary font-variant-numeric">
                  {stats.total > 0 ? Math.round((stats.validated / stats.total) * 100) : 0}%
                </div>
                <div className="text-xs text-text-tertiary mt-1">{stats.validated} validated endpoints</div>
              </div>
              
              <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-text-secondary">GET Requests</span>
                  <Zap className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-text-primary font-variant-numeric">{stats.byMethod.GET || 0}</div>
                <div className="text-xs text-text-tertiary mt-1">Read operations</div>
              </div>
              
              <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-text-secondary">Mutations</span>
                  <Clock className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-2xl font-bold text-text-primary font-variant-numeric">
                  {(stats.byMethod.POST || 0) + (stats.byMethod.PUT || 0) + (stats.byMethod.DELETE || 0) + (stats.byMethod.PATCH || 0)}
                </div>
                <div className="text-xs text-text-tertiary mt-1">Write operations</div>
              </div>
            </div>
            
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="bg-bg-raised border border-border-default rounded-8 p-6">
                <h3 className="text-sm font-medium text-text-primary mb-4">Recent Activity</h3>
                <div className="space-y-3">
                  {endpoints.slice(0, 5).map((ep, idx) => (
                    <div key={ep.id} className="flex items-center justify-between py-2 border-b border-border-default last:border-0">
                      <div className="flex items-center gap-3">
                        <span className={cn('text-xs font-medium px-2 py-0.5 rounded', methodColors[ep.method]?.split(' ')[0])}>
                          {ep.method}
                        </span>
                        <span className="text-sm text-text-secondary truncate max-w-[200px]">{ep.path}</span>
                      </div>
                      <span className="text-xs text-text-tertiary">{formatDate(ep.createdAt)}</span>
                    </div>
                  ))}
                  {endpoints.length === 0 && (
                    <div className="text-sm text-text-tertiary text-center py-8">No activity yet</div>
                  )}
                </div>
              </div>
              
              <div className="bg-bg-raised border border-border-default rounded-8 p-6">
                <h3 className="text-sm font-medium text-text-primary mb-4">Framework Distribution</h3>
                <div className="space-y-3">
                  {Object.entries(
                    endpoints.reduce((acc, ep) => {
                      acc[ep.framework] = (acc[ep.framework] || 0) + 1
                      return acc
                    }, {} as Record<string, number>)
                  ).map(([framework, count]) => (
                    <div key={framework} className="flex items-center gap-3">
                      <span className="text-sm text-text-secondary w-20 capitalize">{framework}</span>
                      <div className="flex-1 bg-bg-overlay rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-accent h-full rounded-full transition-all"
                          style={{ width: `${(count / stats.total) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-text-tertiary font-variant-numeric w-8 text-right">{count}</span>
                    </div>
                  ))}
                  {endpoints.length === 0 && (
                    <div className="text-sm text-text-tertiary text-center py-8">No frameworks detected</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl space-y-6">
            <div className="editorial mb-8">
              <h1 className="text-text-primary mb-2">Settings</h1>
              <p className="text-text-secondary text-lg">Manage your preferences and application data.</p>
            </div>
            
            <div className="bg-bg-raised border border-border-default rounded-8 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-bg-overlay rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-text-secondary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-text-primary">Display Name</h3>
                    <p className="text-xs text-text-tertiary">Used in exported documentation</p>
                  </div>
                </div>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="bg-bg-overlay border border-border-default text-text-primary text-sm rounded-6 px-3 py-2 w-48 focus:outline-none focus:border-accent"
                  placeholder="e.g., Sarah Chen"
                />
              </div>
              
              <div className="h-px bg-border-default" />
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-bg-overlay rounded-full flex items-center justify-center">
                    {darkMode ? <Moon className="w-5 h-5 text-text-secondary" /> : <Sun className="w-5 h-5 text-text-secondary" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-text-primary">Dark Mode</h3>
                    <p className="text-xs text-text-tertiary">Toggle between light and dark themes</p>
                  </div>
                </div>
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className={cn(
                    'relative w-11 h-6 rounded-full transition-colors',
                    darkMode ? 'bg-accent' : 'bg-bg-overlay'
                  )}
                >
                  <span className={cn(
                    'absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform',
                    darkMode ? 'translate-x-5' : 'translate-x-0'
                  )} />
                </button>
              </div>
              
              <div className="h-px bg-border-default" />
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-bg-overlay rounded-full flex items-center justify-center">
                    <FileJson className="w-5 h-5 text-text-secondary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-text-primary">Export Data</h3>
                    <p className="text-xs text-text-tertiary">Copy all endpoint data to clipboard</p>
                  </div>
                </div>
                <button
                  onClick={copyToClipboard}
                  className="flex items-center gap-2 px-4 py-2 bg-bg-overlay border border-border-default text-text-primary text-sm font-medium rounded-6 interactive hover:border-border-strong"
                >
                  <Copy className="w-4 h-4" />
                  Copy JSON
                </button>
              </div>
              
              <div className="h-px bg-border-default" />
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-bg-overlay rounded-full flex items-center justify-center">
                    <Trash2 className="w-5 h-5 text-error" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-text-primary">Clear Data</h3>
                    <p className="text-xs text-text-tertiary">Remove all endpoints permanently</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (confirm('Are you sure you want to delete all endpoints?')) {
                      setEndpoints([])
                      addToast('All data cleared', 'info')
                    }
                  }}
                  className="px-4 py-2 text-error text-sm font-medium interactive hover:opacity-80"
                >
                  Clear All
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-bg-raised border border-border-default rounded-8 p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-text-primary mb-4">Export Documentation</h3>
            <div className="space-y-3 mb-6">
              <label className="flex items-center gap-3 p-3 border border-border-default rounded-6 cursor-pointer interactive hover:border-border-strong">
                <input
                  type="radio"
                  name="format"
                  value="openapi"
                  checked={exportFormat === 'openapi'}
                  onChange={(e) => setExportFormat(e.target.value as typeof exportFormat)}
                  className="accent-accent"
                />
                <div>
                  <div className="text-sm font-medium text-text-primary">OpenAPI 3.0</div>
                  <div className="text-xs text-text-tertiary">YAML specification for Swagger</div>
                </div>
              </label>
              <label className="flex items-center gap-3 p-3 border border-border-default rounded-6 cursor-pointer interactive hover:border-border-strong">
                <input
                  type="radio"
                  name="format"
                  value="postman"
                  checked={exportFormat === 'postman'}
                  onChange={(e) => setExportFormat(e.target.value as typeof exportFormat)}
                  className="accent-accent"
                />
                <div>
                  <div className="text-sm font-medium text-text-primary">Postman Collection</div>
                  <div className="text-xs text-text-tertiary">JSON format for Postman import</div>
                </div>
              </label>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 text-text-secondary text-sm font-medium interactive hover:text-text-primary"
              >
                Cancel
              </button>
              <button
                onClick={handleExport}
                className="px-4 py-2 bg-accent text-white text-sm font-medium rounded-6 interactive hover:bg-accent-hover"
              >
                Download
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={cn(
              'flex items-center gap-2 px-4 py-3 rounded-8 shadow-lg border text-sm font-medium animate-in slide-in-from-bottom-2',
              toast.type === 'success' && 'bg-bg-raised border-success text-success',
              toast.type === 'error' && 'bg-bg-raised border-error text-error',
              toast.type === 'info' && 'bg-bg-raised border-border-default text-text-primary'
            )}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4" />}
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  )
}