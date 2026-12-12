import { useEffect, useRef, useState } from 'react'
import { Bot, ChevronDown, CirclePlus, FileText, Menu, MessageSquare, Settings, Sparkles, Trash2, X, Send } from 'lucide-react'

const starter = [
  { title: 'Explain something', text: 'Explain a complex topic in clear steps.' },
  { title: 'Explore an idea', text: 'Help me think through a new idea.' },
  { title: 'Build something', text: 'Help me plan and build a project.' },
  { title: 'Analyse text', text: 'Summarise or analyse a text.' }
]
function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }

export default function App() {
  const [endpoint, setEndpoint] = useState(read('lumen-api', ''))
  const [messages, setMessages] = useState([])
  const [chats, setChats] = useState(read('lumen-chats', []))
  const [active, setActive] = useState(null)
  const [input, setInput] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState(false)
  const [sidebar, setSidebar] = useState(true)
  const [status, setStatus] = useState('Backend not configured')
  const [statusBusy, setStatusBusy] = useState(false)
  const bottom = useRef(null)
  const fileInput = useRef(null)

  useEffect(() => { localStorage.setItem('lumen-chats', JSON.stringify(chats)) }, [chats])
  useEffect(() => { localStorage.setItem('lumen-api', JSON.stringify(endpoint)) }, [endpoint])
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  function newChat() { setActive(null); setMessages([]); setInput(''); setFiles([]) }
  function openChat(chat) { setActive(chat.id); setMessages(chat.messages) }
  function saveChat(next) {
    const id = active || crypto.randomUUID()
    const entry = { id, title: next.find(m => m.role === 'user')?.content.slice(0, 48) || 'New conversation', messages: next, updated: Date.now() }
    setActive(id); setChats(prev => [entry, ...prev.filter(c => c.id !== id)])
  }
  async function checkConnection() {
    if (!endpoint.trim()) { setStatus('Enter backend URL'); return }
    setStatusBusy(true); setStatus('Checking backend…')
    try {
      const r = await fetch(endpoint.replace(/\/$/, '') + '/health')
      if (!r.ok) throw new Error()
      const d = await r.json()
      setStatus(d.configured ? 'Backend ready' : 'Backend reachable · token not configured')
    } catch { setStatus('Backend unavailable') } finally { setStatusBusy(false) }
  }
  async function attachFiles(selected) {
    if (!endpoint) { setStatus('Configure backend URL first'); setSettings(true); return }
    for (const file of selected) {
      setFiles(prev => [...prev, { name: file.name, state: 'processing' }])
      try {
        const body = new FormData(); body.append('file', file)
        const r = await fetch(endpoint.replace(/\/$/, '') + '/upload', { method: 'POST', body })
        const data = await r.json()
        if (!r.ok) throw new Error(data.detail || 'Upload failed')
        setFiles(prev => prev.map(x => x.name === file.name && x.state === 'processing' ? { name: file.name, text: data.text, state: 'ready' } : x))
      } catch (e) {
        setFiles(prev => prev.map(x => x.name === file.name && x.state === 'processing' ? { name: file.name, state: 'error', error: e.message } : x))
      }
    }
  }
  async function send(text = input) {
    const value = text.trim()
    if ((!value && !files.some(f => f.state === 'ready')) || busy) return
    if (!endpoint.trim()) { setStatus('Configure backend URL first'); setSettings(true); return }
    const ready = files.filter(f => f.state === 'ready')
    const fileContext = ready.map(f => '\n\nAttached file: ' + f.name + '\n' + f.text).join('\n\n')
    const user = { role: 'user', content: value + fileContext }
    const base = [...messages, user]
    setMessages(base); setInput(''); setFiles([]); setBusy(true); setStatus('Generating response…')
    try {
      const r = await fetch(endpoint.replace(/\/$/, '') + '/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: base }) })
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.detail || 'Request failed (' + r.status + ')') }
      const data = await r.json()
      const final = [...base, { role: 'assistant', content: data.response }]
      setMessages(final); saveChat(final); setStatus('Response received')
    } catch (e) {
      const final = [...base, { role: 'assistant', content: 'Lumen could not complete this request. ' + e.message }]
      setMessages(final); saveChat(final); setStatus('Request failed')
    } finally { setBusy(false) }
  }
  function removeChat(id) { setChats(prev => prev.filter(c => c.id !== id)); if (active === id) newChat() }

  return <div className="shell">
    {sidebar && <aside className="sidebar"><div className="brand"><div className="brand-mark"><Sparkles size={19}/></div><span>Lumen <b>AI</b></span><button className="icon-btn side-close" onClick={() => setSidebar(false)}><X size={17}/></button></div>
      <button className="new-chat" onClick={newChat}><CirclePlus size={18}/> New conversation</button><div className="side-label">WORKSPACE</div><div className="side-link active"><MessageSquare size={17}/> AI Chat</div><div className="side-link" onClick={() => setSettings(true)}><Settings size={17}/> Backend settings</div><div className="side-label history-label">RECENT</div><div className="history">{chats.map(chat => <div className={'history-item ' + (active === chat.id ? 'selected' : '')} key={chat.id}><button onClick={() => openChat(chat)}>{chat.title}</button><button className="delete-btn" onClick={() => removeChat(chat.id)} aria-label="Delete conversation"><Trash2 size={14}/></button></div>)}</div><div className="sidebar-bottom"><Bot size={16}/><span>Experimental AI</span></div></aside>}
    <main className="main"><header className="topbar">{!sidebar && <button className="icon-btn" onClick={() => setSidebar(true)}><Menu size={19}/></button>}<div className="model-select"><Bot size={17}/><span>Lumen Assistant</span><ChevronDown size={14}/></div><div className="top-right"><span className="status"><span className="status-dot"/>{status}</span><button className="icon-btn" onClick={() => setSettings(true)}><Settings size={18}/></button></div></header>
      <section className="conversation">{messages.length === 0 ? <div className="welcome"><div className="hero-mark"><Sparkles size={30}/></div><div className="eyebrow">LUMEN AI · EARLY FEEDBACK</div><h1>Illuminate your<br/><span>next idea.</span></h1><p>Connect the Lumen backend to start chatting.<br/>Responses are generated by the deployed model.</p><div className="starter-grid">{starter.map(item => <button key={item.title} className="starter" onClick={() => setInput(item.text)}><strong>{item.title}</strong><span>{item.text}</span></button>)}</div></div> : <div className="messages">{messages.map((m, i) => <div key={i} className={'message ' + m.role}><div className="avatar">{m.role === 'assistant' ? <Sparkles size={16}/> : 'You'}</div><div className="message-body"><div className="role-label">{m.role === 'assistant' ? 'Lumen' : 'You'}</div><div className="content">{m.content}</div></div></div>)}{busy && <div className="thinking"><span/><span/><span/></div>}<div ref={bottom}/></div>}</section>
      <div className="composer-wrap"><form className="composer" onSubmit={e => { e.preventDefault(); send() }}><textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} placeholder="Message Lumen…" rows={1}/>{files.length>0 && <div className="attached">{files.map((f,i)=><span key={i}><FileText size={14}/>{f.name} · {f.state}{f.error ? ': '+f.error : ''}<button type="button" onClick={() => setFiles(prev => prev.filter((_,j)=>j!==i))}><X size={13}/></button></span>)}</div>}<div className="composer-bottom"><div className="composer-info"><button type="button" className="attach-btn" onClick={() => fileInput.current?.click()}><CirclePlus size={17}/> Attach</button><input ref={fileInput} type="file" multiple hidden accept=".pdf,.txt,.md,.csv,.json,.py,.js,.html,.css" onChange={e => {attachFiles(Array.from(e.target.files || []));e.target.value=''}}/></div><button className="send" disabled={(!input.trim() && !files.some(f=>f.state==='ready')) || busy} aria-label="Send"><Send size={17}/></button></div></form><div className="footnote">Lumen AI · Experimental · Verify important responses</div></div>
    </main>
    {settings && <div className="modal-backdrop" onClick={() => setSettings(false)}><div className="settings-panel" onClick={e => e.stopPropagation()}><div className="settings-head"><div><h2>Backend settings</h2><p>Connect to the deployed Lumen API</p></div><button className="icon-btn" onClick={() => setSettings(false)}><X size={19}/></button></div><label>Backend URL<input value={endpoint} onChange={e => setEndpoint(e.target.value)} placeholder="https://your-service.onrender.com"/></label><div className="runtime-note"><Bot size={17}/><div><strong>Independent model backend</strong><span>Enter the deployed backend URL</span></div></div><button className="connect-btn" onClick={checkConnection} disabled={statusBusy}>{statusBusy ? 'Checking…' : 'Check connection'}</button><div role="status" aria-live="polite" style={{ marginTop: 12, padding: '11px 13px', borderRadius: 10, background: status === 'Backend ready' ? '#e8f7ee' : status === 'Backend unavailable' || status === 'Enter backend URL' ? '#fff0f0' : '#f1f3f5', color: status === 'Backend ready' ? '#176b3a' : status === 'Backend unavailable' || status === 'Enter backend URL' ? '#a12626' : '#414b57', fontSize: 13, lineHeight: 1.5 }}><strong>{statusBusy ? 'Connection check' : 'Connection status'}:</strong> {status}</div><div className="security-note">Deploy the backend using the Render instructions in the repository. The backend uses a protected server-side token to access an open-weight model provider.</div></div></div>}
  </div>
}
