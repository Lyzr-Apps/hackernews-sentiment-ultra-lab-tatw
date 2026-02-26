'use client'

import React, { useState, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  HiMagnifyingGlass,
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiChatBubbleLeftRight,
  HiLightBulb,
  HiChartBar,
  HiSignal,
  HiShieldCheck,
  HiClock,
  HiDocumentText,
  HiCheckCircle,
  HiXCircle,
  HiMinusCircle,
  HiExclamationTriangle,
} from 'react-icons/hi2'
import { FiActivity, FiDatabase, FiTrendingUp } from 'react-icons/fi'
import { BiAnalyse } from 'react-icons/bi'

// ---- Constants ----
const AGENT_ID = '69a027b18ded04faf8347c28'

// ---- Types ----
interface ThemeItem {
  theme: string
  description: string
  frequency: string
}

interface NotableComment {
  quote: string
  sentiment: string
  context: string
}

interface SentimentData {
  product_name?: string
  overall_sentiment?: string
  sentiment_score?: number
  confidence_level?: string
  discussion_volume?: string
  summary?: string
  positive_themes?: ThemeItem[]
  negative_themes?: ThemeItem[]
  notable_comments?: NotableComment[]
  market_insights?: string[]
  data_sources_count?: number
  analysis_period?: string
}

// ---- Theme ----
const THEME_VARS = {
  '--background': '220 20% 4%',
  '--foreground': '40 10% 92%',
  '--card': '220 16% 8%',
  '--card-foreground': '40 10% 92%',
  '--primary': '25 95% 50%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '220 14% 14%',
  '--secondary-foreground': '40 10% 80%',
  '--muted': '220 14% 14%',
  '--muted-foreground': '220 10% 50%',
  '--accent': '25 80% 45%',
  '--accent-foreground': '0 0% 100%',
  '--destructive': '0 72% 51%',
  '--destructive-foreground': '0 0% 100%',
  '--border': '220 14% 16%',
  '--input': '220 14% 16%',
  '--ring': '25 95% 50%',
  '--radius': '0.75rem',
} as React.CSSProperties

// ---- Sample Data ----
const SAMPLE_DATA: SentimentData = {
  product_name: 'React',
  overall_sentiment: 'Positive',
  sentiment_score: 0.72,
  confidence_level: 'High',
  discussion_volume: 'High',
  summary: 'React continues to enjoy overwhelmingly positive sentiment on HackerNews. Developers praise its component model, strong ecosystem, and improvements in React 19 including Server Components. Some concerns exist around increasing complexity, but the overall trajectory is strongly positive with growing adoption across enterprise applications.',
  positive_themes: [
    { theme: 'Component Architecture', description: 'Developers consistently praise React\'s compositional model and reusable component patterns', frequency: 'Common' },
    { theme: 'Server Components', description: 'React 19 Server Components receive significant enthusiasm for improving performance and DX', frequency: 'Common' },
    { theme: 'Ecosystem Maturity', description: 'Rich ecosystem of libraries, tools, and community resources is frequently highlighted', frequency: 'Common' },
    { theme: 'Job Market Demand', description: 'Strong employer demand for React developers makes it a career-safe choice', frequency: 'Occasional' },
  ],
  negative_themes: [
    { theme: 'Complexity Growth', description: 'Some developers feel React is becoming too complex with hooks, suspense, and server components', frequency: 'Occasional' },
    { theme: 'Bundle Size', description: 'Concerns about JavaScript bundle size compared to newer frameworks like Svelte or Solid', frequency: 'Rare' },
    { theme: 'Meta Dependency', description: 'Worries about the framework being controlled by a single large corporation', frequency: 'Rare' },
  ],
  notable_comments: [
    { quote: 'React Server Components are a game-changer for full-stack development. The mental model finally clicks after years of SSR hacks.', sentiment: 'Positive', context: 'Discussion on React 19 release thread' },
    { quote: 'The learning curve for new developers is getting steep. Hooks, context, server components, suspense -- it\'s a lot to take in.', sentiment: 'Negative', context: 'Thread about frontend framework comparison' },
    { quote: 'We migrated our entire platform from Angular to React and developer productivity increased by roughly 40%.', sentiment: 'Positive', context: 'Ask HN: Framework migration stories' },
  ],
  market_insights: [
    'React remains the dominant frontend framework with the largest job market share, making it a low-risk technology choice for new projects.',
    'Server Components represent a paradigm shift that could reduce the need for separate BFF (Backend for Frontend) services.',
    'The growing complexity narrative could create opportunities for simpler frameworks like Svelte and Solid in smaller projects.',
    'Enterprise adoption continues to accelerate, with major financial institutions and healthcare companies standardizing on React.',
    'The AI/LLM tooling ecosystem is heavily React-first, giving React developers early access to cutting-edge AI integration patterns.',
  ],
  data_sources_count: 47,
  analysis_period: 'Last 6 months',
}

// ---- Markdown Renderer ----
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-orange-300">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ---- Utility Functions ----
function getSentimentColor(sentiment?: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s === 'positive') return 'text-emerald-400'
  if (s === 'negative') return 'text-red-400'
  if (s === 'mixed') return 'text-amber-400'
  return 'text-gray-400'
}

function getSentimentBgColor(sentiment?: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s === 'positive') return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
  if (s === 'negative') return 'bg-red-500/15 text-red-400 border-red-500/30'
  if (s === 'mixed') return 'bg-amber-500/15 text-amber-400 border-amber-500/30'
  return 'bg-gray-500/15 text-gray-400 border-gray-500/30'
}

function getScoreColor(score?: number): string {
  const s = score ?? 0
  if (s >= 0.5) return 'text-emerald-400'
  if (s >= 0.1) return 'text-emerald-300'
  if (s >= -0.1) return 'text-amber-400'
  if (s >= -0.5) return 'text-orange-400'
  return 'text-red-400'
}

function getConfidenceColor(level?: string): string {
  const l = (level ?? '').toLowerCase()
  if (l === 'high') return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
  if (l === 'medium') return 'bg-amber-500/15 text-amber-400 border-amber-500/30'
  return 'bg-red-500/15 text-red-400 border-red-500/30'
}

function getVolumeColor(volume?: string): string {
  const v = (volume ?? '').toLowerCase()
  if (v === 'high') return 'bg-blue-500/15 text-blue-400 border-blue-500/30'
  if (v === 'medium') return 'bg-sky-500/15 text-sky-400 border-sky-500/30'
  if (v === 'low') return 'bg-gray-500/15 text-gray-400 border-gray-500/30'
  return 'bg-gray-500/15 text-gray-400 border-gray-500/30'
}

function getFrequencyColor(freq?: string): string {
  const f = (freq ?? '').toLowerCase()
  if (f === 'common') return 'bg-orange-500/20 text-orange-300 border-orange-500/30'
  if (f === 'occasional') return 'bg-amber-500/15 text-amber-300 border-amber-500/25'
  return 'bg-gray-500/15 text-gray-400 border-gray-500/25'
}

function getSentimentIcon(sentiment?: string) {
  const s = (sentiment ?? '').toLowerCase()
  if (s === 'positive') return <HiCheckCircle className="w-4 h-4 text-emerald-400" />
  if (s === 'negative') return <HiXCircle className="w-4 h-4 text-red-400" />
  if (s === 'mixed') return <HiMinusCircle className="w-4 h-4 text-amber-400" />
  return <HiMinusCircle className="w-4 h-4 text-gray-400" />
}

// ---- Sentiment Gauge Component ----
function SentimentGauge({ score }: { score: number }) {
  const normalizedPercent = ((score + 1) / 2) * 100
  const clampedPercent = Math.max(0, Math.min(100, normalizedPercent))

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-full max-w-xs h-6 rounded-full bg-gray-800 overflow-hidden border border-gray-700/50">
        <div className="absolute inset-0 flex">
          <div className="w-1/2 bg-gradient-to-r from-red-600/30 via-orange-500/20 to-amber-500/10" />
          <div className="w-1/2 bg-gradient-to-r from-amber-500/10 via-lime-500/20 to-emerald-600/30" />
        </div>
        <div
          className="absolute top-0 bottom-0 w-1 bg-white shadow-lg shadow-white/50 rounded-full transition-all duration-700"
          style={{ left: `calc(${clampedPercent}% - 2px)` }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-px h-full bg-gray-600/50" />
        </div>
      </div>
      <div className="flex justify-between w-full max-w-xs text-xs text-gray-500 px-1">
        <span>-1.0</span>
        <span>0</span>
        <span>+1.0</span>
      </div>
    </div>
  )
}

// ---- Loading Dots Component ----
function LoadingDots() {
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '0ms' }} />
      <div className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '150ms' }} />
      <div className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  )
}

// ---- Loading Skeleton ----
function ResultSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-gray-800/60 border border-gray-700/30" />
        ))}
      </div>
      <div className="h-40 rounded-xl bg-gray-800/60 border border-gray-700/30" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-64 rounded-xl bg-gray-800/60 border border-gray-700/30" />
        <div className="h-64 rounded-xl bg-gray-800/60 border border-gray-700/30" />
      </div>
      <div className="h-48 rounded-xl bg-gray-800/60 border border-gray-700/30" />
    </div>
  )
}

// ---- Error Boundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-gray-100">
          <div className="text-center p-8 max-w-md">
            <HiExclamationTriangle className="w-12 h-12 text-orange-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Main Page ----
export default function Page() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<SentimentData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const displayData: SentimentData | null = showSample ? SAMPLE_DATA : data

  const handleAnalyze = useCallback(async () => {
    const trimmed = query.trim()
    if (!trimmed) return

    setLoading(true)
    setError(null)
    setData(null)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(
        `Analyze HackerNews sentiment for: ${trimmed}`,
        AGENT_ID
      )

      if (result.success) {
        const rawResult = result?.response?.result || result?.response
        const parsed = parseLLMJson(rawResult)
        if (parsed && typeof parsed === 'object' && !parsed.error) {
          setData(parsed as SentimentData)
        } else {
          setError('Unable to parse the analysis response. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [query])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !loading) {
        handleAnalyze()
      }
    },
    [handleAnalyze, loading]
  )

  const positiveThemes = Array.isArray(displayData?.positive_themes) ? displayData.positive_themes : []
  const negativeThemes = Array.isArray(displayData?.negative_themes) ? displayData.negative_themes : []
  const notableComments = Array.isArray(displayData?.notable_comments) ? displayData.notable_comments : []
  const marketInsights = Array.isArray(displayData?.market_insights) ? displayData.market_insights : []
  const sentimentScore = typeof displayData?.sentiment_score === 'number' ? displayData.sentiment_score : null

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-gray-950 text-gray-100">
        {/* Header */}
        <header className="border-b border-gray-800/80 bg-gray-950/80 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
                <HiArrowTrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-gray-100">
                  HackerNews Market Sentiment Analyzer
                </h1>
                <p className="text-xs text-gray-500 hidden sm:block">
                  Gauge public sentiment from HackerNews discussions
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-gray-500">Sample Data</span>
              <Switch
                checked={showSample}
                onCheckedChange={(checked) => {
                  setShowSample(checked)
                  if (checked) {
                    setError(null)
                  }
                }}
                className="data-[state=checked]:bg-orange-500"
              />
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Search Section */}
          <section className="relative">
            <div className="bg-gradient-to-b from-gray-900/80 to-gray-950 rounded-2xl border border-gray-800/60 p-6 sm:p-8">
              <div className="text-center mb-6">
                <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent mb-2">
                  Analyze Market Sentiment
                </h2>
                <p className="text-gray-400 text-sm max-w-lg mx-auto">
                  Enter any product, technology, or company name to analyze how the HackerNews community feels about it.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
                <div className="relative flex-1">
                  <HiMagnifyingGlass className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter a product or technology (e.g., React, Tesla, ChatGPT)"
                    disabled={loading}
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-gray-800/60 border border-gray-700/60 text-gray-100 placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all disabled:opacity-50"
                  />
                </div>
                <button
                  onClick={handleAnalyze}
                  disabled={loading || !query.trim()}
                  className="h-12 px-6 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-medium text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 min-w-[140px]"
                >
                  {loading ? (
                    <>
                      <BiAnalyse className="w-4 h-4 animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <HiMagnifyingGlass className="w-4 h-4" />
                      <span>Analyze</span>
                    </>
                  )}
                </button>
              </div>
              {loading && (
                <div className="mt-4 flex flex-col items-center gap-2">
                  <LoadingDots />
                  <p className="text-xs text-gray-500">Searching HackerNews discussions and analyzing sentiment... This may take up to 60 seconds.</p>
                </div>
              )}
            </div>
          </section>

          {/* Error Display */}
          {error && !showSample && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
              <HiXCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-red-300 font-medium">Analysis Failed</p>
                <p className="text-xs text-red-400/80 mt-1">{error}</p>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && !showSample && <ResultSkeleton />}

          {/* Results */}
          {displayData && !loading && (
            <div className="space-y-6">
              {/* Product Name & Score Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-100">
                    {displayData?.product_name ?? 'Analysis Results'}
                  </h2>
                  {displayData?.analysis_period && (
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-500">
                      <HiClock className="w-3.5 h-3.5" />
                      <span>{displayData.analysis_period}</span>
                    </div>
                  )}
                </div>
                {sentimentScore !== null && (
                  <div className="flex items-center gap-3">
                    <span className={`text-4xl font-bold ${getScoreColor(sentimentScore)}`}>
                      {sentimentScore > 0 ? '+' : ''}{sentimentScore.toFixed(2)}
                    </span>
                    <span className="text-xs text-gray-500 max-w-[80px] leading-tight">Sentiment Score</span>
                  </div>
                )}
              </div>

              {/* Metrics Cards Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Overall Sentiment */}
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <FiActivity className="w-4 h-4 text-gray-500" />
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">Sentiment</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {getSentimentIcon(displayData?.overall_sentiment)}
                      <Badge className={`text-xs border ${getSentimentBgColor(displayData?.overall_sentiment)}`}>
                        {displayData?.overall_sentiment ?? 'N/A'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                {/* Confidence */}
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <HiShieldCheck className="w-4 h-4 text-gray-500" />
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">Confidence</span>
                    </div>
                    <Badge className={`text-xs border ${getConfidenceColor(displayData?.confidence_level)}`}>
                      {displayData?.confidence_level ?? 'N/A'}
                    </Badge>
                  </CardContent>
                </Card>

                {/* Discussion Volume */}
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <HiSignal className="w-4 h-4 text-gray-500" />
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">Volume</span>
                    </div>
                    <Badge className={`text-xs border ${getVolumeColor(displayData?.discussion_volume)}`}>
                      {displayData?.discussion_volume ?? 'N/A'}
                    </Badge>
                  </CardContent>
                </Card>

                {/* Data Sources */}
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <FiDatabase className="w-4 h-4 text-gray-500" />
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">Sources</span>
                    </div>
                    <span className="text-2xl font-bold text-gray-100">
                      {displayData?.data_sources_count ?? 0}
                    </span>
                    <span className="text-xs text-gray-500 ml-1.5">posts analyzed</span>
                  </CardContent>
                </Card>
              </div>

              {/* Sentiment Gauge */}
              {sentimentScore !== null && (
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <HiChartBar className="w-4 h-4 text-orange-400" />
                      <span className="text-sm font-medium text-gray-300">Sentiment Score Range</span>
                    </div>
                    <SentimentGauge score={sentimentScore} />
                  </CardContent>
                </Card>
              )}

              {/* Summary */}
              {displayData?.summary && (
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <HiDocumentText className="w-5 h-5 text-orange-400" />
                      <CardTitle className="text-base text-gray-100">Summary</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-gray-300 leading-relaxed">
                      {renderMarkdown(displayData.summary)}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Themes Tabs */}
              <Tabs defaultValue="positive" className="w-full">
                <TabsList className="bg-gray-800/60 border border-gray-700/40">
                  <TabsTrigger
                    value="positive"
                    className="data-[state=active]:bg-emerald-500/15 data-[state=active]:text-emerald-400 text-gray-400"
                  >
                    <HiArrowTrendingUp className="w-4 h-4 mr-1.5" />
                    Positive ({positiveThemes.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="negative"
                    className="data-[state=active]:bg-red-500/15 data-[state=active]:text-red-400 text-gray-400"
                  >
                    <HiArrowTrendingDown className="w-4 h-4 mr-1.5" />
                    Negative ({negativeThemes.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="positive">
                  {positiveThemes.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 text-sm">
                      No positive themes identified.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                      {positiveThemes.map((theme, idx) => (
                        <Card key={idx} className="bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40 transition-colors">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0 mt-0.5" />
                                <h4 className="font-semibold text-sm text-emerald-300">{theme?.theme ?? 'Theme'}</h4>
                              </div>
                              {theme?.frequency && (
                                <Badge className={`text-[10px] border flex-shrink-0 ${getFrequencyColor(theme.frequency)}`}>
                                  {theme.frequency}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 leading-relaxed pl-4">
                              {theme?.description ?? ''}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="negative">
                  {negativeThemes.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 text-sm">
                      No negative themes identified.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                      {negativeThemes.map((theme, idx) => (
                        <Card key={idx} className="bg-red-500/5 border-red-500/20 hover:border-red-500/40 transition-colors">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-red-400 flex-shrink-0 mt-0.5" />
                                <h4 className="font-semibold text-sm text-red-300">{theme?.theme ?? 'Theme'}</h4>
                              </div>
                              {theme?.frequency && (
                                <Badge className={`text-[10px] border flex-shrink-0 ${getFrequencyColor(theme.frequency)}`}>
                                  {theme.frequency}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 leading-relaxed pl-4">
                              {theme?.description ?? ''}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              {/* Notable Comments */}
              {notableComments.length > 0 && (
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <HiChatBubbleLeftRight className="w-5 h-5 text-orange-400" />
                      <CardTitle className="text-base text-gray-100">Notable Comments</CardTitle>
                    </div>
                    <CardDescription className="text-xs text-gray-500">
                      Key quotes from HackerNews discussions
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {notableComments.map((comment, idx) => (
                        <div
                          key={idx}
                          className="relative pl-4 border-l-2 border-gray-700/60 hover:border-orange-500/50 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex-1">
                              <p className="text-sm text-gray-300 italic leading-relaxed">
                                &ldquo;{comment?.quote ?? ''}&rdquo;
                              </p>
                              <div className="flex items-center gap-3 mt-2">
                                <div className="flex items-center gap-1.5">
                                  {getSentimentIcon(comment?.sentiment)}
                                  <span className={`text-xs font-medium ${getSentimentColor(comment?.sentiment)}`}>
                                    {comment?.sentiment ?? 'Unknown'}
                                  </span>
                                </div>
                                {comment?.context && (
                                  <span className="text-xs text-gray-500 truncate max-w-[250px]">
                                    {comment.context}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Market Insights */}
              {marketInsights.length > 0 && (
                <Card className="bg-gray-900/80 border-gray-800/60">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <HiLightBulb className="w-5 h-5 text-amber-400" />
                      <CardTitle className="text-base text-gray-100">Market Insights</CardTitle>
                    </div>
                    <CardDescription className="text-xs text-gray-500">
                      Actionable takeaways from the analysis
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {marketInsights.map((insight, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-3 p-3 rounded-lg bg-gray-800/40 border border-gray-700/30 hover:border-amber-500/30 transition-colors"
                        >
                          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/15 text-amber-400 text-xs font-bold flex-shrink-0 mt-0.5">
                            {idx + 1}
                          </div>
                          <p className="text-sm text-gray-300 leading-relaxed">
                            {typeof insight === 'string' ? insight : String(insight ?? '')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Empty State */}
          {!displayData && !loading && !error && (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-2xl bg-gray-800/60 border border-gray-700/40 flex items-center justify-center mx-auto mb-5">
                <FiTrendingUp className="w-8 h-8 text-gray-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-400 mb-2">
                No Analysis Yet
              </h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                Enter a product, technology, or company name above to discover how the HackerNews community perceives it. The analyzer will scan recent discussions and provide comprehensive sentiment analysis.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {['React', 'ChatGPT', 'Rust', 'Tesla', 'Kubernetes'].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => {
                      setQuery(suggestion)
                      inputRef.current?.focus()
                    }}
                    className="px-3 py-1.5 text-xs text-gray-400 bg-gray-800/60 border border-gray-700/40 rounded-full hover:border-orange-500/40 hover:text-orange-300 transition-all"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Agent Status Section */}
          <Card className="bg-gray-900/60 border-gray-800/40">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId ? 'bg-orange-400 animate-pulse' : 'bg-emerald-400'}`} />
                  <div>
                    <p className="text-xs font-medium text-gray-400">
                      HackerNews Sentiment Analyzer Agent
                    </p>
                    <p className="text-[10px] text-gray-600 font-mono">
                      ID: {AGENT_ID}
                    </p>
                  </div>
                </div>
                <Badge
                  className={`text-[10px] border ${activeAgentId ? 'bg-orange-500/15 text-orange-400 border-orange-500/30' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}
                >
                  {activeAgentId ? 'Processing' : 'Ready'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-800/40 py-6 mt-8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center">
            <p className="text-xs text-gray-600">
              Powered by <span className="text-gray-500 font-medium">Lyzr</span>
            </p>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  )
}
