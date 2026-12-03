import { lazy, Suspense, useEffect, useState } from 'react'
import { stops, type Stop } from './portfolio-data'
import './App.css'

const CityCanvas = lazy(() => import('./CityCanvas'))

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M5 15 15 5M6 5h9v9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function ProjectDiagram({ stop }: { stop: Stop }) {
  return <div className={`project-visual project-visual--${stop.id}`}>
    <svg className="project-diagram" viewBox="0 0 760 400" role="img" aria-label={`Schéma visuel de ${stop.name}`}>
      <rect width="760" height="400" fill="#ded9cd" />
      <path d="M0 329 760 274v126H0Z" fill="#d5d0c5" />
      <path d="M-20 345 780 282" stroke="#f0ece3" strokeWidth="27" />
      <path d="M-20 345 780 282" stroke="#b7b0a2" strokeWidth="1" strokeDasharray="3 8" />
      <g fill="#78816f"><circle cx="86" cy="92" r="24"/><circle cx="128" cy="123" r="17"/><circle cx="673" cy="92" r="23"/><circle cx="627" cy="124" r="18"/><circle cx="92" cy="268" r="20"/><circle cx="670" cy="240" r="22"/></g>
      <g fill="#f2eee6" stroke="#8d877b" strokeWidth="2">
        {stop.id === 'hospital' && <><path d="M210 83h332v65H210z"/><path d="M210 148h75v158h-75z"/><path d="M467 148h75v158h-75z"/><path d="M285 227h182v79H285z" fill="#b9b39f"/><path d="M312 98h52v24h-52zm72 0h52v24h-52zm72 0h52v24h-52z" fill="#9cb0ad"/><path d="M326 246h100v60H326z" fill="#89927c"/></>}
        {stop.id === 'nova' && <><path d="M172 91h205v78H172z"/><path d="M383 77h220v94H383z" fill="#d1c3aa"/><path d="M240 177h331v133H240z"/><path d="M270 201h92v84h-92z" fill="#9eb2b0"/><path d="M384 201h157v28H384z" fill="#c58c70"/><path d="M384 243h157v42H384z" fill="#9eb2b0"/><path d="m336 91 44-29 44 29" stroke="#a9654d" strokeWidth="7" fill="none"/></>}
        {stop.id === 'limete' && <><path d="M174 94h412v60H174z"/><path d="M174 154h72v130h-72z"/><path d="M514 154h72v130h-72z"/><path d="M246 227h268v57H246z" fill="#cbb99d"/><path d="M271 111h63v20h-63zm95 0h63v20h-63zm95 0h63v20h-63z" fill="#c28c70"/><path d="M286 177h40v36h-40zm75 0h40v36h-40zm75 0h40v36h-40z" fill="#9eb2b0"/></>}
        {stop.id === 'water' && <><path d="M0 292c112-57 175 37 273-11 107-53 150-26 238-65s176-9 269-66v250H0z" fill="#95b4b4" stroke="none"/><path d="M190 229c0-55 55-99 122-99s122 44 122 99" fill="#f2eee6"/><path d="M220 229v-52h184v52"/><path d="M244 172v-52h139v52" fill="#c49a6b"/><path d="M178 254c85-40 147-37 226-4m-193 22c72-23 118-25 169-9" fill="none" stroke="#eef0e8" strokeWidth="5"/><path d="M0 292c112-57 175 37 273-11 107-53 150-26 238-65s176-9 269-66" fill="none" stroke="#718e8c" strokeWidth="2"/></>}
        {stop.id === 'vuluka' && <><circle cx="380" cy="194" r="115" fill="#cbbca9"/><circle cx="380" cy="194" r="82" fill="#e8dfd2"/><circle cx="380" cy="194" r="46" fill="#bf7358"/><path d="M366 202 389 91l18 112-25 13z" fill="#a9654d" stroke="none"/><path d="M247 277h266M267 298h226M292 319h176" fill="none" stroke="#a9a193" strokeWidth="9"/><path d="M223 149v54m34-84v55m282-55v57m35-28v56m-140-133v55" stroke="#827769" strokeWidth="10"/></>}
        {stop.id === 'about' && <><path d="M255 99h250v178H255z"/><path d="m234 99 146-67 146 67" fill="#c3a989"/><path d="M288 141h75v136h-75z" fill="#9eb2b0"/><path d="M386 141h88v65h-88z" fill="#c9bda9"/><path d="M386 219h88v58h-88z" fill="#a9654d"/></>}
        {stop.id === 'contact' && <><path d="M243 112h274v162H243z"/><path d="m223 112 157-61 157 61" fill="#c3a989"/><path d="M278 150h86v124h-86z" fill="#9eb2b0"/><path d="M392 150h87v124h-87z" fill="#c9bda9"/><path d="M380 50v-23" stroke="#a9654d" strokeWidth="7"/></>}
      </g>
      <g fill="none" stroke="#aaa394" strokeWidth="2"><path d="M152 315h456M170 328h420"/><path d="M206 62h344" strokeDasharray="2 7"/></g>
    </svg>
    <span className="diagram-label">SCHÉMA D’EXPLORATION</span>
  </div>
}

function Blueprint() {
  return <svg className="blueprint" viewBox="0 0 820 650" aria-hidden="true" fill="none">
    <path d="M80 554 404 370l336 176-330 101L80 554Z" stroke="currentColor" strokeWidth="1.2"/>
    <path d="m156 510 1-181 119-70 121 67v183M157 329l120 69 120-69M277 398v180M216 294v181M337 294v182M182 353l36 21m-36 18 36 21m-36 18 36 20m82-79 40-23m-40 46 40-24m-40 48 40-24m131 100V301l87-50 88 48v104m-175-102 87 49 88-50m-88 50v92m-49-117v94m98-95v96" stroke="currentColor" strokeWidth="1.15"/>
    <path d="m421 485 128-72 151 82-127 78-152-88Zm-92-193 47-28 47 27-46 28-48-27Zm-180 37 67-39m136 118 57-33m171 40 47-28m-490 152 88 48m250-65 101 56M75 605l332-101m81 139 262-83" stroke="currentColor" strokeWidth=".8"/>
    <path d="M213 208v-43h124v43m-109 0v-28h93v28m-76-29v-33m57 33v-33m-20 121v-53h53v53m-29-53v-37m29 37h23m187 86v-64h73v64m-52-64v-42m26 42v-42m-59 107h104" stroke="currentColor" strokeWidth="1"/>
    <circle cx="405" cy="494" r="5" stroke="currentColor"/><path d="M405 478v32m-16-16h32" stroke="currentColor" strokeWidth=".7"/>
  </svg>
}

function ProjectCard({ stop, close }: { stop: Stop; close: () => void }) {
  return <aside className="project-card" key={stop.id} aria-live="polite">
    <button className="card-close" onClick={close} aria-label="Fermer le projet"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.2" /></svg></button>
    <ProjectDiagram stop={stop} />
    <div className="card-copy"><p className="card-kind">{stop.kind}</p><h2>{stop.name}</h2><p>{stop.description}</p><div className="card-foot"><span>{stop.detail}</span>{stop.id !== 'contact' && <span className="arrow-mark"><ArrowIcon /></span>}</div></div>
  </aside>
}

function App() {
  const [entered, setEntered] = useState(false)
  const [selected, setSelected] = useState<Stop>()
  const [panelOpen, setPanelOpen] = useState(false)
  const choose = (stop: Stop) => { setSelected(stop); setPanelOpen(true) }
  const reset = () => { setSelected(undefined); setPanelOpen(false) }
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') reset() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return <main className={`portfolio ${entered ? 'is-entered' : ''}`}>
    <div className="brand"><span className="brand-mark">M.</span><span>MICHELANGE<br/>MATABARO</span></div>
    {entered && <>
      <div className="city-canvas"><Suspense fallback={<div className="city-loading">La ville prend forme…</div>}><CityCanvas selected={selected} onSelect={choose} /></Suspense></div>
      <header className="city-top"><button className="wordmark" onClick={reset}>MICHELANGE <span>MATABARO</span></button><span className="city-location"><i/> KINSHASA, RDC</span></header>
      <div className="city-intro"><p>PORTFOLIO D’ARCHITECTURE · 2026</p><h1>Une ville de projets,<br/><em>une vision en mouvement.</em></h1><span>Choisissez un bâtiment pour découvrir son histoire.</span></div>
      <nav className="district-nav" aria-label="Explorer les lieux">{stops.map((stop, i) => <button key={stop.id} className={selected?.id === stop.id ? 'active' : ''} onClick={() => choose(stop)}><span>{String(i + 1).padStart(2, '0')}</span>{stop.name}</button>)}</nav>
      <div className="city-legend"><span className="legend-dot"/> SÉLECTIONNER UN PROJET <span className="legend-rule"/> EXPLORATION GUIDÉE</div>
      {panelOpen && selected && <ProjectCard stop={selected} close={reset} />}
      <button className="overview-btn" onClick={reset}><ArrowIcon /> VUE D’ENSEMBLE</button>
    </>}
    {!entered && <section className="cover"><Blueprint /><div className="cover-grain" />
      <div className="cover-copy"><span className="cover-line"/><h1>Michelange<br/><em>Matabaro</em></h1><p className="cover-title">PORTFOLIO 3D · ARCHITECTURE</p><p className="cover-desc">Une ville à parcourir.<br/>Des lieux, des idées et des histoires à découvrir.</p><button className="start-button" onClick={() => setEntered(true)}><span>Commencer la visite</span><b><ArrowIcon /></b></button><span className="cover-year">KINSHASA · 2026</span></div>
      <div className="cover-side-note">ARCHITECTURE<br/> & TERRITOIRES<br/><span>04°19′S · 15°19′E</span></div><div className="cover-bottom"><span>PORTFOLIO PERSONNEL</span><span>FAITES DÉFILER LA VILLE À VOTRE RYTHME</span><span>01 — 07</span></div>
    </section>}
  </main>
}

export default App
