import { useEffect, useState } from 'react'
import {
  Check, Clock, LayoutGrid, List, LoaderCircle, Megaphone, Monitor, RefreshCw, Search, Terminal,
} from 'lucide-react'
import { useFeatureFlags } from '../../controller/featureFlagsController.js'

function Title({ icon: Icon, children }) {
  return <h2><span className="title-icon"><Icon size={20} /></span>{children}</h2>
}

function Loading({ children }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spinner" size={22} aria-hidden="true" />
      {children}
    </div>
  )
}

function Preview({ rows, busy }) {
  const announcement = rows.announcement_text
  const menu = rows.menu_enabled.value
  const showAnnouncement = announcement.status === 'found' || announcement.status === 'error'
  return (
    <section className="panel">
      <header><Title icon={Monitor}>หน้าตัวอย่าง</Title></header>
      <div className="preview-body">
        {showAnnouncement && (
          <div className="announcement">
            <span className="announcement-icon"><Megaphone size={23} /></span>
            <div><h3>ประกาศ</h3><div role="status"><Value row={announcement} /></div></div>
          </div>
        )}
        {menu && <div className="menu"><LayoutGrid size={18} />เมนูบริการตัวอย่าง</div>}
        {!showAnnouncement && !menu && (
          busy ? <Loading>กำลังโหลดหน้าตัวอย่าง…</Loading> : <div className="empty">ไม่มีประกาศหรือเมนูให้แสดง</div>
        )}
      </div>
    </section>
  )
}

function Value({ row, name, busy }) {
  if (row.status === 'unloaded') return busy
    ? <span className="skeleton" role="status" aria-label="กำลังโหลด" />
    : <span className="muted">ยังไม่มีข้อมูล</span>
  if (row.status === 'missing') return <span className="notice">ไม่พบ key <code>{name}</code></span>
  if (row.status === 'error') {
    const saved = Object.hasOwn(row, 'value')
    return <>
      {saved && <Value row={{ status: 'found', value: row.value }} name={name} />}
      <small className="error">{row.message}{saved ? ' · แสดงค่าล่าสุดที่อ่านสำเร็จ' : ''}</small>
    </>
  }
  const { value } = row
  if (typeof value !== 'boolean') {
    const display = typeof value === 'string' && value !== '' ? value : JSON.stringify(value, null, 2)
    return <span className="value">{display}</span>
  }
  return (
    <>
      <span className={`bool ${value ? 'on' : 'off'}`}>
        {value && <Check size={14} />}<code>{String(value)}</code>
      </span>
      {!value && name === 'menu_enabled' && <small>ซ่อนเมนูเพราะค่าเป็น false</small>}
    </>
  )
}

function Results({ rows, busy, reload, loadedAt, buttonStyle }) {
  return (
    <section className="panel">
      <header>
        <Title icon={List}>ผลการโหลดค่า</Title>
        <button style={buttonStyle} disabled={busy} onClick={reload}>
          <RefreshCw className={busy ? 'spinner' : undefined} size={17} />{busy ? 'กำลังโหลด…' : 'โหลดค่าใหม่'}
        </button>
      </header>
      <div className="results-body" aria-live="polite" aria-busy={busy}>
        <table>
          <thead><tr><th scope="col">ชื่อ key</th><th scope="col">ค่าที่อ่านได้</th></tr></thead>
          <tbody>
            {Object.entries(rows).map(([name, row]) => (
              <tr key={name}>
                <th scope="row"><code>{name}</code></th>
                <td><Value name={name} row={row} busy={busy} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {loadedAt && <small className="timestamp"><Clock size={15} />ตรวจล่าสุด {loadedAt.toLocaleTimeString('th-TH', { hour12: false })} น.</small>}
      </div>
    </section>
  )
}

function Lookup({ buttonStyle }) {
  const [input, setInput] = useState('')
  const { lookup, lookupKey, lookupResult, reading: busy } = useFeatureFlags()
  const key = input.trim()
  const result = lookupKey === key ? lookupResult : null
  const value = result?.value
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value
  return (
    <section className="panel lookup">
      <header><Title icon={Terminal}>ลองอ่านค่าด้วยชื่อ key</Title></header>
      <div className="lookup-body">
        <form onSubmit={event => {
          event.preventDefault()
          lookup(key)
        }}>
          <label htmlFor="key-name">ชื่อ key จาก Console</label>
          <div className="input-line">
            <input id="key-name" value={input} onChange={event => setInput(event.target.value)}
              placeholder="menu_enabled" autoComplete="off" autoCapitalize="none" spellCheck={false} />
            <button style={buttonStyle} disabled={!key || busy}>
              {busy ? <><LoaderCircle className="spinner" size={17} />กำลังอ่าน…</> : <><Search size={17} />อ่านค่า</>}
            </button>
          </div>
        </form>
        <div aria-live="polite" aria-busy={busy}>
          <span className="field-label">ผลการอ่านค่า</span>
          {result ? (
            <div className="lookup-result">
              {Object.hasOwn(result, 'value') && <span className="type">{type}</span>}
              <Value row={result} name={key} />
            </div>
          ) : busy ? <Loading>กำลังโหลดข้อมูล…</Loading> : <div className="awaiting">รอการอ่านค่า</div>}
        </div>
      </div>
    </section>
  )
}

export function RemoteConfigDemoPage() {
  const { snapshot, busy, preview, loadedAt, reload } = useFeatureFlags()
  useEffect(() => {
    reload()
  }, [reload])

  const { button_color, ...rows } = preview
  if (button_color.status === 'missing') rows.button_color = button_color
  const color = button_color.value
  const buttonStyle = color && CSS.supports('color', color) ? { backgroundColor: color } : undefined
  return (
    <>
      <div className="masthead">
        <div className="page-intro">
          <h1>หน้าสาธิต Remote Config</h1>
          <p>เมื่อแก้ค่าใน Console ให้กด “โหลดค่าใหม่” เพื่ออัปเดตหน้าตัวอย่าง</p>
        </div>
      </div>
      <main>
        <div className="dashboard">
          <Preview rows={rows} busy={busy && !snapshot} />
          <Results rows={rows} busy={busy} loadedAt={loadedAt} reload={reload} buttonStyle={buttonStyle} />
        </div>
        <Lookup buttonStyle={buttonStyle} />
      </main>
    </>
  )
}
