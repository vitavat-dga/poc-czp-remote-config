import { useEffect, useState } from 'react'
import { Monitor, SlidersHorizontal } from 'lucide-react'
import { RemoteConfigDemoPage } from './pages/remoteConfigDemoPage.jsx'

const pages = [
  { id: 'demo', label: 'หน้าสาธิต', icon: Monitor, component: RemoteConfigDemoPage },
]

function getCurrentPage() {
  const id = window.location.hash.slice(1)
  return pages.find(page => page.id === id) ?? pages[0]
}

export function HomePage() {
  const [currentPage, setCurrentPage] = useState(getCurrentPage)
  const Page = currentPage.component

  useEffect(() => {
    const onHashChange = () => setCurrentPage(getCurrentPage())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <div className="app-shell">
      <nav className="sidebar" aria-label="เมนูหลัก">
        <div className="brand">
          <span className="brand-icon"><SlidersHorizontal size={24} /></span>
          <div className="brand-name">CZP <span>Remote Config</span></div>
        </div>
        <h2>เมนูหลัก</h2>
        <ul>
          {pages.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <a href={`#${id}`} aria-label={label} aria-current={currentPage.id === id ? 'page' : undefined}>
                <Icon size={18} /><span>{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="workspace" id={currentPage.id}>
        <Page />
      </div>
    </div>
  )
}
