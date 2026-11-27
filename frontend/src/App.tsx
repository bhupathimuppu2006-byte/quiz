import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, BookOpen, Brain, Check, ChevronDown, CircleHelp, Clock3,
  Code2, Database, Globe2, History, Home, LogOut, Menu, Network,
  Shield, Sparkles, Target, UserRound, X,
} from 'lucide-react'
import axios from 'axios'
import toast, { Toaster } from 'react-hot-toast'

const WeeklyPerformanceChart = lazy(() => import('./AnalyticsCharts').then((module) => ({ default: module.WeeklyPerformanceChart })))
const CategoryPerformanceChart = lazy(() => import('./AnalyticsCharts').then((module) => ({ default: module.CategoryPerformanceChart })))

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})
const currentYear = new Date().getFullYear()

type User = { id: string; username: string; email: string; createdAt: string }
type Quiz = { _id: string; title: string; category: string; difficulty: string; description: string; questions?: unknown[] }
type Question = { id: string; questionText: string; options: string[] }
type ResultDetail = {
  _id: string
  category: string
  difficulty: string
  score: number
  totalQuestions: number
  percentage: number
  completedAt: string
  answers: Array<{ questionId: string; selectedAnswer: string; correctAnswer: string; explanation: string; isCorrect: boolean }>
}
type ResultSummary = Pick<ResultDetail, '_id' | 'category' | 'difficulty' | 'score' | 'totalQuestions' | 'percentage' | 'completedAt'>
type AuthContextValue = { user: User | null; loading: boolean; setUser: (user: User | null) => void; signOut: () => Promise<void> }
const AuthContext = createContext<AuthContextValue | null>(null)

function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.data?.message) return error.response.data.message
    if (!error.response) return 'Cannot reach the MindSprint API. Start it with npm run dev and check backend/.env.'
    return 'The server returned an unexpected response. Please try again.'
  }
  return 'Something went wrong. Please try again.'
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<{ user: User }>('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const signOut = async () => {
    await api.post('/auth/logout')
    setUser(null)
  }
  const value = useMemo(() => ({ user, loading, setUser, signOut }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  return user ? <>{children}</> : <Navigate to="/login" replace />
}

const categoryDetails: Record<string, { icon: typeof Code2; color: string; description: string }> = {
  Programming: { icon: Code2, color: 'violet', description: 'Build sharper foundations in languages, algorithms, and code.' },
  'Web Development': { icon: Globe2, color: 'cyan', description: 'Explore the technologies that power the modern web.' },
  Cybersecurity: { icon: Shield, color: 'rose', description: 'Practice the principles behind safer digital systems.' },
  'Database Management': { icon: Database, color: 'amber', description: 'Get confident with data, queries, and database design.' },
  'General Knowledge': { icon: Brain, color: 'blue', description: 'Expand your perspective across the world around you.' },
  'Aptitude and Reasoning': { icon: Target, color: 'green', description: 'Strengthen logic, patterns, and problem-solving.' },
  'Operating Systems': { icon: BookOpen, color: 'indigo', description: 'Understand the systems that make computers work.' },
  'Computer Networks': { icon: Network, color: 'pink', description: 'Learn how devices and services communicate.' },
}

function Header() {
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const logout = async () => {
    try {
      await signOut()
      navigate('/')
      toast.success('You are signed out.')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }
  return (
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark"><Brain size={19} /></span><span>mind<span className="brand-accent">sprint</span></span></Link>
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
      <nav className={menuOpen ? 'nav-links nav-open' : 'nav-links'}>
        {user ? <>
          <Link to="/dashboard"><Home size={16} />Dashboard</Link>
          <Link to="/categories"><BookOpen size={16} />Quizzes</Link>
          <Link to="/history"><History size={16} />History</Link>
          <Link to="/profile"><UserRound size={16} />Profile</Link>
          <button className="nav-logout" onClick={logout}><LogOut size={15} />Sign out</button>
        </> : <>
          <Link to="/about">About</Link>
          <Link className="nav-login" to="/login">Log in</Link>
          <Link className="button button-small" to="/register">Get started <ArrowRight size={15} /></Link>
        </>}
      </nav>
    </header>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return <div className="app-shell"><Header /><main>{children}</main><footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><Brain size={17} /></span><span>mind<span className="brand-accent">sprint</span></span></Link><span>Think Faster. Learn Smarter.</span><span>© {currentYear} MindSprint</span></footer></div>
}

function LoadingScreen() {
  return <div className="loading-screen"><span className="loader" /><span>Getting your space ready…</span></div>
}

function HomePage() {
  return <Shell>
    <section className="hero">
      <div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
      <motion.div className="hero-copy" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}>
        <div className="eyebrow"><Sparkles size={14} /> YOUR NEXT BIG IDEA STARTS HERE</div>
        <h1>Challenge your mind.<br /><span className="gradient-text">Unlock your potential.</span></h1>
        <p>Small daily challenges. Big leaps in confidence. Build your knowledge, one satisfying answer at a time.</p>
        <div className="hero-actions"><Link className="button" to="/register">Start learning <ArrowRight size={17} /></Link><Link className="button button-ghost" to="/about">Explore MindSprint</Link></div>
        <div className="hero-proof"><span className="proof-avatars"><i>J</i><i>A</i><i>M</i></span><span>Curiosity looks good on you</span><span className="proof-stars">★★★★★</span></div>
      </motion.div>
      <motion.div className="hero-visual" initial={{ opacity: 0, scale: .92, rotate: -2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: .8, delay: .12 }}>
        <div className="visual-glow" />
        <div className="quiz-preview">
          <div className="preview-head"><div className="preview-icon"><Brain size={19} /></div><div><span className="preview-label">QUICK SPRINT</span><strong>Web Development</strong></div><span className="preview-dots">•••</span></div>
          <div className="preview-progress"><span /></div>
          <div className="preview-meta">QUESTION 04 <span>08:42</span></div>
          <h3>What does CSS stand for?</h3>
          <div className="preview-option selected"><i><Check size={12} /></i>Cascading Style Sheets</div>
          <div className="preview-option"><i />Creative Styling System</div>
          <div className="preview-option"><i />Computer Style Source</div>
          <div className="preview-foot"><span>04 / 10</span><span className="preview-next">Next <ArrowRight size={14} /></span></div>
        </div>
        <div className="float-card float-score"><span className="score-check"><Check size={14} /></span><span><b>Nice work!</b><small>4 in a row</small></span><span className="sparkle-small">✦</span></div>
        <div className="float-card float-streak"><span>⚡</span><span><b>On a roll</b><small>15 min well spent</small></span></div>
      </motion.div>
      <div className="hero-bottom-note"><span className="tiny-spark">✳</span> Learning that keeps you coming back <span className="note-line" /></div>
    </section>
    <section className="stats-strip"><div><strong>8</strong><span>curiosity-filled topics</span></div><i /><div><strong>3</strong><span>ways to challenge yourself</span></div><i /><div><strong>10</strong><span>questions per sprint</span></div><i /><div><strong>15<span>m</span></strong><span>to make it count</span></div></section>
    <section className="section home-categories"><div className="section-heading"><div><div className="eyebrow">PICK YOUR PATH</div><h2>A little curiosity goes a long way.</h2></div><Link className="text-link" to="/register">See all topics <ArrowRight size={16} /></Link></div><div className="category-grid">{Object.keys(categoryDetails).slice(0, 4).map((name, index) => <CategoryTile key={name} name={name} index={index} />)}</div></section>
    <section className="cta-panel"><div className="cta-spark">✳</div><div><span className="eyebrow">READY WHEN YOU ARE</span><h2>Make your next 15 minutes count.</h2><p>No pressure. Just progress, one question at a time.</p></div><Link className="button" to="/register">Find your first sprint <ArrowRight size={16} /></Link></section>
  </Shell>
}

function CategoryTile({ name, index }: { name: string; index: number }) {
  const detail = categoryDetails[name] || { icon: BookOpen, color: 'violet', description: 'Find your next topic to explore.' }
  const Icon = detail.icon
  return <motion.div className={`category-tile tile-${detail.color}`} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .06 }} whileHover={{ y: -4 }}>
    <div className="tile-icon"><Icon size={20} /></div><div className="tile-arrow"><ArrowRight size={15} /></div><h3>{name}</h3><p>{detail.description}</p><div className="tile-foot"><span>3 difficulty levels</span><span className="tile-dot" /></div>
  </motion.div>
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' })
  if (user) return <Navigate to="/dashboard" replace />
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isRegister && form.password !== form.confirm) {
      toast.error('Those passwords don’t match yet.')
      return
    }
    setBusy(true)
    try {
      const { data } = await api.post<{ user: User }>(`/auth/${mode}`, isRegister
        ? { username: form.username, email: form.email, password: form.password }
        : { email: form.email, password: form.password })
      setUser(data.user)
      toast.success(isRegister ? 'Your MindSprint space is ready!' : 'Welcome back!')
      navigate('/dashboard')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }
  return <Shell><section className="auth-layout">
    <motion.div className="auth-story" initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }}>
      <div className="eyebrow"><Sparkles size={14} /> A BETTER KIND OF BRAIN BREAK</div><h1>{isRegister ? <>Your next<br /><span className="gradient-text">aha! moment</span><br />is waiting.</> : <>Good to<br /><span className="gradient-text">see you</span><br />again.</>}</h1><p>{isRegister ? 'Create your free account and make curiosity part of your everyday.' : 'Pick up where you left off. Your next little win is just around the corner.'}</p>
      <div className="story-note"><span>✦</span><span>“The secret of getting ahead is getting started.”<small>— Mark Twain</small></span></div>
    </motion.div>
    <motion.div className="auth-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08 }}>
      <div className="auth-card-heading"><div><span className="eyebrow">{isRegister ? 'LET’S GET YOU STARTED' : 'YOUR SPACE IS READY'}</span><h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2></div><div className="auth-card-icon"><UserRound size={19} /></div></div>
      <p className="auth-intro">{isRegister ? 'A few details and you’re in.' : 'Enter your details to sign in.'}</p>
      <form className="form" onSubmit={submit}>
        {isRegister && <label>Your name<input autoComplete="name" required minLength={2} maxLength={30} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="What should we call you?" /></label>}
        <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
        <label>Password<input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : 1} maxLength={72} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} /></label>
        {isRegister && <label>Confirm password<input type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} placeholder="Enter your password again" /></label>}
        <button className="button form-submit" type="submit" disabled={busy}>{busy ? <><span className="button-loader" />{isRegister ? 'Creating your account…' : 'Signing you in…'}</> : <>{isRegister ? 'Create my account' : 'Sign in'} <ArrowRight size={17} /></>}</button>
      </form>
      <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to MindSprint?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></p>
      <div className="privacy-note"><Shield size={14} /> Your account stays yours. We keep your details secure.</div>
    </motion.div>
  </section></Shell>
}

function AboutPage() {
  const values = [['Curiosity first', 'Learning works best when it feels like play, not a chore.'], ['Progress over perfection', 'Every question is a chance to learn something new.'], ['Built for real life', 'Short sprints fit into the time you already have.']]
  return <Shell><section className="page-hero"><div className="eyebrow">A LITTLE ABOUT US</div><h1>Learning should feel like<br /><span className="gradient-text">a spark, not a slog.</span></h1><p>MindSprint turns spare moments into small, satisfying steps forward.</p></section><section className="section about-grid"><article className="about-feature"><div className="tile-icon tile-violet"><Brain /></div><h2>What is MindSprint?</h2><p>A friendly place to stretch your thinking with thoughtful quizzes across technology, logic, and the world around us. Pick a topic, choose your pace, and see what clicks.</p></article>{values.map(([title, text], index) => <article className="about-value" key={title}><span className="value-index">0{index + 1}</span><h3>{title}</h3><p>{text}</p></article>)}</section><section className="section about-topics"><div className="eyebrow">ROOM TO EXPLORE</div><h2>Eight topics. Lots of “oh, interesting.”</h2><div className="topic-pills">{Object.keys(categoryDetails).map((name) => <span key={name}>{name}</span>)}</div><p className="muted-copy">Choose Easy, Moderate, or Difficult. Each sprint is ten questions and a chance to learn something new.</p></section><section className="cta-panel"><div><span className="eyebrow">COME ON IN</span><h2>Start with what makes you curious.</h2></div><Link className="button" to="/register">Create a free account <ArrowRight size={16} /></Link></section></Shell>
}

function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<{ completed: number; average: number; highest: number; recent: Array<{ _id: string; category: string; difficulty: string; percentage: number; completedAt: string }>; weeklyPerformance: Array<{ date: string; percentage: number }>; categoryPerformance: Array<{ category: string; average: number }> }>()
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  useEffect(() => {
    Promise.all([api.get('/users/dashboard-stats'), api.get('/quizzes')])
      .then(([statsRes, quizRes]) => { setStats(statsRes.data); setQuizzes(quizRes.data.quizzes) })
      .catch((error) => toast.error(getErrorMessage(error)))
  }, [])
  return <Shell><section className="dashboard-page">
    <div className="dashboard-welcome"><div><div className="eyebrow"><Sparkles size={13} /> YOUR LEARNING SPACE</div><h1>Good to see you, <span className="gradient-text">{user?.username.split(' ')[0]}.</span></h1><p>Ready to give your brain a little stretch?</p></div><Link className="button" to="/categories">Start a quiz <ArrowRight size={16} /></Link></div>
    <div className="metric-grid"><Metric label="Sprints completed" value={stats?.completed ?? '—'} icon={<Check />} tone="purple" /><Metric label="Average score" value={stats ? `${stats.average}%` : '—'} icon={<Target />} tone="cyan" /><Metric label="Personal best" value={stats ? `${stats.highest}%` : '—'} icon={<Sparkles />} tone="amber" /><Metric label="Available quizzes" value={quizzes.length || '—'} icon={<BookOpen />} tone="rose" /></div>
    <div className="dashboard-charts"><article className="panel chart-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR MOMENTUM</span><h2>Recent progress</h2></div><span className="chart-caption">Latest 7 sprints</span></div>{stats?.weeklyPerformance.length ? <Suspense fallback={<div className="chart-loading">Preparing your chart…</div>}><WeeklyPerformanceChart data={stats.weeklyPerformance} /></Suspense> : <EmptyState text="Your score story starts with your first sprint." />}</article>
      <article className="panel chart-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR STRONG SUITS</span><h2>By topic</h2></div></div>{stats?.categoryPerformance.length ? <Suspense fallback={<div className="chart-loading">Preparing your chart…</div>}><CategoryPerformanceChart data={stats.categoryPerformance} /></Suspense> : <EmptyState text="Your topic averages will appear after a sprint." />}<Link className="text-link topic-link" to="/categories">Browse all topics <ArrowRight size={14} /></Link></article>
    </div>
    <article className="panel recent-panel"><div className="panel-heading"><div><span className="eyebrow">A LOOK BACK</span><h2>Recent sprints</h2></div><Link className="text-link" to="/history">View history <ArrowRight size={14} /></Link></div>{stats?.recent.length ? <div className="recent-list">{stats.recent.map((item) => <div className="recent-row" key={item._id}><div className="recent-book"><BookOpen size={17} /></div><div className="recent-title"><strong>{item.category}</strong><span>{item.difficulty} · {new Date(item.completedAt).toLocaleDateString()}</span></div><span className="recent-score">{item.percentage}%</span><span className="recent-status">{item.percentage >= 60 ? 'On track' : 'Keep at it'}</span></div>)}</div> : <EmptyState text="No sprints yet. Pick a topic to get going." action={<Link className="text-link" to="/categories">Explore quizzes <ArrowRight size={14} /></Link>} />}</article>
  </section></Shell>
}

function Metric({ label, value, icon, tone }: { label: string; value: string | number; icon: ReactNode; tone: string }) {
  return <motion.article className="metric-card" whileHover={{ y: -3 }}><span className={`metric-icon metric-${tone}`}>{icon}</span><span className="metric-value">{value}</span><span className="metric-label">{label}</span><span className="metric-trend">Your progress, your pace</span></motion.article>
}

function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Brain size={20} /></span><p>{text}</p>{action}</div>
}

function CategoriesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api.get<{ quizzes: Quiz[] }>('/quizzes').then(({ data }) => setQuizzes(data.quizzes)).catch((error) => toast.error(getErrorMessage(error))).finally(() => setLoading(false))
  }, [])
  return <Shell><section className="categories-page"><div className="page-heading"><div><div className="eyebrow">FIND YOUR NEXT SPRINT</div><h1>What are you <span className="gradient-text">curious about?</span></h1><p>Pick a topic, choose your level, and give it a go.</p></div><span className="question-count"><BookOpen size={16} /> {quizzes.length} quizzes to explore</span></div>
    {loading ? <LoadingScreen /> : <div className="category-list">{Object.entries(categoryDetails).map(([name, detail], i) => {
      const Icon = detail.icon
      return <motion.article className={`category-card category-${detail.color}`} key={name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .04 }}>
        <div className="category-card-head"><span className="category-large-icon"><Icon size={21} /></span><div><h2>{name}</h2><p>{detail.description}</p></div><ChevronDown size={16} /></div>
        <div className="difficulty-row">{['Easy', 'Moderate', 'Difficult'].map((level) => {
          const quiz = quizzes.find((item) => item.category === name && item.difficulty === level)
          return <div className="difficulty-choice" key={level}><span className={`difficulty-dot difficulty-${level.toLowerCase()}`} /><div><strong>{level}</strong><small>10 questions · 15 min</small></div>{quiz ? <Link className="start-link" to={`/quiz/${quiz._id}`}>Start <ArrowRight size={14} /></Link> : <span className="coming-soon">Add quiz data</span>}</div>
        })}</div>
      </motion.article>
    })}</div>}
  </section></Shell>
}

function QuizPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [quiz, setQuiz] = useState<{ id: string; title: string; category: string; difficulty: string }>()
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [current, setCurrent] = useState(0)
  const [seconds, setSeconds] = useState(15 * 60)
  const [submitting, setSubmitting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submissionId, setSubmissionId] = useState('')
  useEffect(() => {
    api.get<{ quiz: typeof quiz; questions: Question[] }>(`/quizzes/${id}/questions`).then(({ data }) => { setQuiz(data.quiz); setQuestions(data.questions); setSubmissionId(crypto.randomUUID()) }).catch((error) => { toast.error(getErrorMessage(error)); navigate('/categories') })
  }, [id, navigate])
  const doSubmit = useCallback(async () => {
    if (submitting) return
    setSubmitting(true)
    try {
      const { data } = await api.post(`/quizzes/${id}/submit`, { answers, submissionId })
      navigate(`/results/${data.result._id}`)
    } catch (error) {
      toast.error(getErrorMessage(error))
      setSubmitting(false)
    }
  }, [answers, id, navigate, submissionId, submitting])
  useEffect(() => {
    if (!questions.length || submitting) return
    if (seconds <= 0) return
    const timer = window.setTimeout(() => {
      if (seconds === 1) void doSubmit()
      else setSeconds((value) => value - 1)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [seconds, questions.length, submitting, doSubmit])
  if (!quiz || !questions.length) return <Shell><LoadingScreen /></Shell>
  const question = questions[current]
  const answeredCount = Object.keys(answers).length
  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  return <Shell><section className="quiz-page">
    <div className="quiz-top"><Link to="/categories" className="back-link"><ArrowLeft size={16} /> Exit sprint</Link><span className="quiz-category">{quiz.category} <span>·</span> {quiz.difficulty}</span><div className={`quiz-timer ${seconds < 60 ? 'timer-danger' : ''}`}><Clock3 size={16} />{time}</div></div>
    <div className="quiz-progress-copy"><span>QUESTION {String(current + 1).padStart(2, '0')} <span>OF {String(questions.length).padStart(2, '0')}</span></span><span>{answeredCount} answered</span></div>
    <div className="quiz-progress-track"><span style={{ width: `${((current + 1) / questions.length) * 100}%` }} /></div>
    <div className="quiz-layout"><article className="quiz-question-card"><AnimatePresence mode="wait"><motion.div key={question.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: .18 }}><span className="question-index">0{current + 1}</span><h1>{question.questionText}</h1><p className="select-hint">Choose the answer that feels right.</p><div className="answer-options">{question.options.map((option, i) => <button key={option} className={`answer-option ${answers[question.id] === option ? 'answer-selected' : ''}`} onClick={() => setAnswers({ ...answers, [question.id]: option })}><span className="option-letter">{String.fromCharCode(65 + i)}</span>{option}{answers[question.id] === option && <Check size={17} className="answer-check" />}</button>)}</div></motion.div></AnimatePresence><div className="quiz-controls"><button className="button button-ghost" onClick={() => setCurrent(Math.max(0, current - 1))} disabled={current === 0}><ArrowLeft size={16} /> Previous</button>{current < questions.length - 1 ? <button className="button" onClick={() => setCurrent(current + 1)}>Next question <ArrowRight size={16} /></button> : <button className="button" onClick={() => setShowConfirm(true)}>Finish sprint <Check size={16} /></button>}</div></article>
      <aside className="question-nav panel"><div className="question-nav-head"><strong>Your questions</strong><span>{answeredCount}/{questions.length}</span></div><div className="question-nav-grid">{questions.map((item, index) => <button key={item.id} className={`${index === current ? 'nav-current' : ''} ${answers[item.id] ? 'nav-answered' : ''}`} onClick={() => setCurrent(index)}>{index + 1}</button>)}</div><div className="question-legend"><span><i className="legend-current" />Current</span><span><i className="legend-answered" />Answered</span><span><i />Unanswered</span></div><div className="quiz-reminder"><Clock3 size={15} /> Your progress is saved as you go.</div></aside>
    </div>
  </section>
  {showConfirm && <div className="modal-backdrop" onClick={() => setShowConfirm(false)}><div className="confirm-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowConfirm(false)} aria-label="Close"><X size={17} /></button><div className="modal-icon"><CircleHelp size={22} /></div><h2>Ready to wrap up?</h2><p>You’ve answered {answeredCount} out of {questions.length} questions. You can still go back and fill in any gaps.</p><div className="modal-actions"><button className="button button-ghost" onClick={() => setShowConfirm(false)}>Keep going</button><button className="button" onClick={() => void doSubmit()} disabled={submitting}>{submitting ? 'Sending…' : 'Submit sprint'} <ArrowRight size={15} /></button></div></div></div>}
  {submitting && <div className="submitting-overlay"><span className="loader" /><strong>Scoring your sprint…</strong><span>One moment while we check your answers.</span></div>}
  </Shell>
}

function ResultPage() {
  const { id = '' } = useParams()
  const [result, setResult] = useState<ResultDetail | null>(null)
  const navigate = useNavigate()
  useEffect(() => { api.get<{ result: ResultDetail }>(`/results/${id}`).then(({ data }) => setResult(data.result)).catch((error) => { toast.error(getErrorMessage(error)); navigate('/history') }) }, [id, navigate])
  if (!result) return <Shell><LoadingScreen /></Shell>
  const percentage = result.percentage
  return <Shell><section className="result-page"><div className="result-confetti">✦　✧　✦</div><div className="eyebrow">SPRINT COMPLETE</div><h1>{percentage >= 60 ? 'Look at you go!' : 'Every try is a step forward.'}</h1><p className="result-subtitle">{result.category} · {result.difficulty}</p><div className="result-score-wrap"><div className="result-score"><strong>{percentage}%</strong><span>YOUR SCORE</span></div></div><div className="result-summary"><div><strong>{result.score}<small>/{result.totalQuestions}</small></strong><span>correct answers</span></div><div><strong>{result.totalQuestions - result.score}</strong><span>to revisit</span></div><div><strong>{percentage >= 60 ? 'Passed' : 'Keep going'}</strong><span>60% to pass</span></div></div><div className="result-actions"><Link className="button" to="/categories">Try another sprint <ArrowRight size={16} /></Link><Link className="button button-ghost" to="/history">View history</Link></div><div className="answer-review"><h2>Quick review</h2>{result.answers.map((answer, i) => <article className="review-item" key={answer.questionId}><span className={answer.isCorrect ? 'review-mark right' : 'review-mark wrong'}>{answer.isCorrect ? <Check size={14} /> : <X size={14} />}</span><div><strong>Question {i + 1}</strong><p>{answer.isCorrect ? 'You got it right.' : `Your answer: ${answer.selectedAnswer || 'No answer'}`}</p><p className="review-correct">Answer: {answer.correctAnswer}</p><small>{answer.explanation}</small></div></article>)}</div></section></Shell>
}

function HistoryPage() {
  const [results, setResults] = useState<ResultSummary[]>([])
  const [category, setCategory] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  useEffect(() => {
    const params = new URLSearchParams()
    params.set('page', String(page))
    if (category) params.set('category', category)
    if (difficulty) params.set('difficulty', difficulty)
    if (sort === 'highest') params.set('sort', sort)
    api.get(`/results/my-results?${params}`).then(({ data }) => { setResults(data.results); setPages(data.pages) }).catch((error) => toast.error(getErrorMessage(error)))
  }, [category, difficulty, sort, page])
  return <Shell><section className="history-page"><div className="page-heading"><div><div className="eyebrow">YOUR MINDSPRINT STORY</div><h1>A little look <span className="gradient-text">back.</span></h1><p>Every attempt is progress worth keeping.</p></div><div className="history-filters"><select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}><option value="">All topics</option>{Object.keys(categoryDetails).map((item) => <option key={item}>{item}</option>)}</select><select value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setPage(1) }}><option value="">All levels</option>{['Easy', 'Moderate', 'Difficult'].map((item) => <option key={item}>{item}</option>)}</select><select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}><option value="newest">Newest first</option><option value="highest">Highest score</option></select></div></div>
    <article className="panel history-panel">{results.length ? <>{results.map((item) => <Link to={`/results/${item._id}`} className="history-row" key={item._id}><div className="history-book"><BookOpen size={18} /></div><div className="history-main"><strong>{item.category}</strong><span>{item.difficulty} · {new Date(item.completedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span></div><span className="history-score">{item.score}/{item.totalQuestions}</span><span className="history-percent">{item.percentage}%</span><span className={`pass-pill ${item.percentage >= 60 ? 'pass' : ''}`}>{item.percentage >= 60 ? 'Passed' : 'Keep going'}</span><ArrowRight size={16} className="history-arrow" /></Link>)}<div className="pagination"><button className="button button-ghost" onClick={() => setPage((value) => value - 1)} disabled={page <= 1}><ArrowLeft size={14} /> Previous</button><span>Page {page} of {pages}</span><button className="button button-ghost" onClick={() => setPage((value) => value + 1)} disabled={page >= pages}>Next <ArrowRight size={14} /></button></div></> : <EmptyState text="Your quiz history will show up here after your first sprint." action={<Link className="text-link" to="/categories">Choose a quiz <ArrowRight size={14} /></Link>} />}</article>
  </section></Shell>
}

function ProfilePage() {
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState<{ attempts: number; average: number; highest: number; difficultyPerformance: Array<{ difficulty: string; average: number }> }>()
  const [username, setUsername] = useState(user?.username || '')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.get('/users/profile').then(({ data }) => { setProfile(data); setUsername(data.user.username) }).catch((error) => toast.error(getErrorMessage(error))) }, [])
  const save = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.put('/users/profile', { username })
      setUser(data.user)
      toast.success('Your name has been updated.')
    } catch (error) { toast.error(getErrorMessage(error)) } finally { setBusy(false) }
  }
  return <Shell><section className="profile-page"><div className="page-heading"><div><div className="eyebrow">YOUR PROFILE</div><h1>Your space, <span className="gradient-text">your pace.</span></h1><p>Keep your account details up to date.</p></div></div><div className="profile-grid"><article className="panel profile-card"><div className="profile-avatar">{user?.username.charAt(0).toUpperCase()}</div><span className="eyebrow">MINDSPRINT MEMBER</span><h2>{user?.username}</h2><p>{user?.email}</p><span className="joined-date">Learning since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'today'}</span></article><article className="panel profile-edit"><span className="eyebrow">ACCOUNT DETAILS</span><h2>Make yourself at home.</h2><form className="form" onSubmit={save}><label>Your display name<input value={username} required minLength={2} maxLength={30} onChange={(e) => setUsername(e.target.value)} /></label><label>Email address<input value={user?.email || ''} disabled /></label><button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save changes'} <Check size={16} /></button></form></article></div><div className="metric-grid profile-metrics"><Metric label="Completed sprints" value={profile?.attempts ?? '—'} icon={<Check />} tone="purple" /><Metric label="Average score" value={profile ? `${profile.average}%` : '—'} icon={<Target />} tone="cyan" /><Metric label="Personal best" value={profile ? `${profile.highest}%` : '—'} icon={<Sparkles />} tone="amber" /></div><article className="panel profile-difficulty"><div className="panel-heading"><div><span className="eyebrow">HOW YOU’RE GROWING</span><h2>Progress by difficulty</h2></div></div>{['Easy', 'Moderate', 'Difficult'].map((level) => { const average = profile?.difficultyPerformance.find((item) => item.difficulty === level)?.average; return <div className="difficulty-progress" key={level}><span>{level}</span><div><i style={{ width: `${average ?? 0}%` }} /></div><strong>{average === undefined ? '—' : `${average}%`}</strong></div> })}</article></section></Shell>
}

function App() {
  return <BrowserRouter><AuthProvider><Toaster position="top-center" toastOptions={{ style: { background: '#1b1b2c', color: '#f5f4ff', border: '1px solid #34344b' } }} /><AnimatePresence mode="wait"><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
    <Route path="/categories" element={<RequireAuth><CategoriesPage /></RequireAuth>} />
    <Route path="/quiz/:id" element={<RequireAuth><QuizPage /></RequireAuth>} />
    <Route path="/results/:id" element={<RequireAuth><ResultPage /></RequireAuth>} />
    <Route path="/history" element={<RequireAuth><HistoryPage /></RequireAuth>} />
    <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AnimatePresence></AuthProvider></BrowserRouter>
}

export default App
