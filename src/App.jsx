import { useEffect, useRef, useState } from 'react'
import { Activity, Bot, ChevronDown, CirclePlus, Cpu, Globe, Menu, MessageSquare, Settings, Shield, Sparkles, Trash2, Wifi, X } from 'lucide-react'

const starter = [
  { title: 'Explain something', text: 'Explain a complex topic in clear steps.' },
  { title: 'Explore an idea', text: 'Help me think through a new idea.' },
  { title: 'Build something', text: 'Help me plan and build a project.' },
  { title: 'Analyse text', text: 'Summarise or analyse text I provide.' }
]

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

export default function App() {
  const [endpoint, setEndpoint] = useState(read('lumen-endpoint', 'http://localhost:11434'))
  const [model, setModel] = useState(read('lumen-model', 'llama3.2'))
  const [messages, setMessages] = useState([])
  const [chats, setChats] = useState(read('lumen-chats', []))
  const [active, setActive] = useState(null)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState(false)
  const [sidebar, setSidebar] = useState(true)
  const [status, setStatus] = useState('Not connected')
  const [models, setModels] = useState([])
  const bottom = useRef(null)

  useEffect(() => { localStorage.setItem('lumen-chats', JSON.stringify(chats)) }, [chats])
  useEffect(() => { localStorage.setItem('lumen-endpoint', JSON.stringify(endpoint)) }, [endpoint])
  useEffect(() => { localStorage.setItem('lumen-model', JSON.stringify(model)) }, [model])
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  function newChat() {
    setActive(null)
    setMessages([])
    setInput('')
  }

  function openChat(chat) {
    setActive(chat.id)
    setMessages(chat.messages)
  }

  function saveChat(next) {
    const id = active || crypto.randomUUID()
    const entry = { id, title: next.find(m => m.role === 'user')?.content.slice(0, 48) || 'New conversation', messages: next, updated: Date.now() }
    setActive(id)
    setChats(prev => [entry, ...prev.filter(c => c.id !== id)])
  }

  async function checkConnection() {
    setStatus('Checking…')
    try {
      const r = await fetch(endpoint.replace(/\/$/, '') + '/api/tags')
      if (!r.ok) throw new Error('Runtime returned ' + r.status)
      const data = await r.json()
      setModels(data.models || [])
      setStatus('Connected')
    } catch {
      setStatus('Unable to connect')
      setModels([])
    }
  }

  async function send(text = input) {
    const value = text.trim()
    if (!value || busy) return
    const user = { role: 'user', content: value }
    const base = [...messages, user]
    setMessages(base)
    setInput('')
    setBusy(true)
    setStatus('Thinking…')
    const assistant = { role: 'assistant', content: '' }
    setMessages([...base, assistant])
    try {
      const response = await fetch(endpoint.replace(/\/$/, '') + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: base, stream: true })
      })
      if (!response.ok) throw new Error('Request failed (' + response.status + '). Check the model runtime and configuration.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''
      let pending = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        pending += decoder.decode(value, { stream: true })
        const lines = pending.split('\n')
        pending = lines.pop() || ''
        for (const line of lines) {
          if (!line.trim()) continue
          const data = JSON.parse(line)
          accumulated += data.message?.content || ''
          setMessages([...base, { role: 'assistant', content: accumulated }])
        }
      }
      const final = [...base, { role: 'assistant', content: accumulated }]
      setMessages(final)
      saveChat(final)
      setStatus('Connected')
    } catch (e) {
      const final = [...base, { role: 'assistant', content: 'I could not reach the local model. ' + e.message + '\n\nCheck that Ollama is running, that the selected model is installed, and that local browser access is configured.' }]
      setMessages(final)
      saveChat(final)
      setStatus('Connection issue')
    } finally {
      setBusy(false)
    }
  }

  function removeChat(id) {
    setChats(prev => prev.filter(c => c.id !== id))
    if (active === id) newChat()
  }

  return <div className="shell">
    {sidebar && <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Sparkles size={19}/></div><span>Lumen <b>AI</b></span><button className="icon-btn side-close" onClick={() => setSidebar(false)}><X size={17}/></button></div>
      <button className="new-chat" onClick={newChat}><CirclePlus size={18}/> New conversation</button>
      <div className="side-label">WORKSPACE</div>
      <div className="side-link active"><MessageSquare size={17}/> AI Chat</div>
      <div className="side-link"><Cpu size={17}/> Model runtime <span className="mini-dot"/></div>
      <div className="side-link" onClick={() => setSettings(true)}><Settings size={17}/> Settings</div>
      <div className="side-label history-label">RECENT</div>
      <div className="history">
        {chats.map(chat => <div className={'history-item ' + (active === chat.id ? 'selected' : '')} key={chat.id}>
          <button onClick={() => openChat(chat)}>{chat.title}</button><button className="delete-btn" onClick={() => removeChat(chat.id)} aria-label="Delete conversation"><Trash2 size={14}/></button>
        </div>)}
      </div>
      <div className="sidebar-bottom"><Shield size={16}/><span>Local-first workspace</span></div>
    </aside>}
    <main className="main">
      <header className="topbar">
        {!sidebar && <button className="icon-btn" onClick={() => setSidebar(true)}><Menu size={19}/></button>}
        <div className="model-select"><Bot size={17}/><span>Lumen Assistant</span><ChevronDown size={14}/></div>
        <div className="top-right"><span className={'status ' + (status === 'Connected' ? 'online' : '')}><span className="status-dot"/>{status}</span><button className="icon-btn" onClick={() => setSettings(true)}><Settings size={18}/></button></div>
      </header>
      <section className="conversation">
        {messages.length === 0 ? <div className="welcome">
          <div className="hero-mark"><Sparkles size={30}/></div>
          <div className="eyebrow">YOUR INDEPENDENT AI WORKSPACE</div>
          <h1>Illuminate your<br/><span>next idea.</span></h1>
          <p>Lumen is designed to run with models you host and control.<br/>Connect a local model to begin.</p>
          <div className="starter-grid">{starter.map(item => <button key={item.title} className="starter" onClick={() => setInput(item.text)}><strong>{item.title}</strong><span>{item.text}</span></button>)}</div>
        </div> : <div className="messages">
          {messages.map((m, i) => <div key={i} className={'message ' + m.role}><div className="avatar">{m.role === 'assistant' ? <Sparkles size={16}/> : 'You'}</div><div className="message-body"><div className="role-label">{m.role === 'assistant' ? 'Lumen' : 'You'}</div><div className="content">{m.content}</div></div></div>)}
          {busy && <div className="thinking"><span/><span/><span/></div>}
          <div ref={bottom}/>
        </div>}
      </section>
      <div className="composer-wrap">
        <form className="composer" onSubmit={e => { e.preventDefault(); send() }}>
          <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} placeholder="Message Lumen…" rows={1}/>
          <div className="composer-bottom"><div className="composer-info"><Wifi size={14}/><span>{model}</span></div><button className="send" disabled={!input.trim() || busy} aria-label="Send"><Sparkles size={17}/></button></div>
        </form>
        <div className="footnote">Lumen AI · Self-hosted model connection · Responses may need verification</div>
      </div>
    </main>
    {settings && <div className="modal-backdrop" onClick={() => setSettings(false)}><div className="settings-panel" onClick={e => e.stopPropagation()}>
      <div className="settings-head"><div><h2>Settings</h2><p>Connect to your local model runtime</p></div><button className="icon-btn" onClick={() => setSettings(false)}><X size={19}/></button></div>
      <label>Runtime endpoint<input value={endpoint} onChange={e => setEndpoint(e.target.value)} placeholder="http://localhost:11434"/></label>
      <label>Model name<input value={model} onChange={e => setModel(e.target.value)} placeholder="llama3.2"/></label>
      <div className="runtime-note"><Activity size={17}/><div><strong>Local runtime</strong><span>Ollama-compatible chat endpoint</span></div></div>
      <button className="connect-btn" onClick={checkConnection}>Check connection</button>
      <div className="model-list">{models.length ? models.map(m => <button key={m.name} onClick={() => setModel(m.name)}>{m.name}</button>) : <span>Installed models will appear here when the runtime is reachable.</span>}</div>
      <div className="security-note"><Shield size={16}/>Do not expose an unauthenticated model endpoint to the public internet. This browser connection is intended for local testing.</div>
    </div></div>}
  </div>
}