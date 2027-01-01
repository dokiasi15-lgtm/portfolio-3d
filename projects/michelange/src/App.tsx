import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { DefaultLoadingManager } from 'three'
import { stops, type Artifact, type Stop } from './portfolio-data'
import './App.css'

const CityCanvas = lazy(() => import('./CityCanvas'))

class CityErrorBoundary extends Component<{ children: ReactNode; onError: (message: string) => void }, { failed: boolean; message: string }> {
  state = { failed: false, message: '' }
  static getDerivedStateFromError(error: unknown) {
    return { failed: true, message: error instanceof Error ? error.message : String(error) }
  }
  componentDidCatch(error: Error) {
    console.error('Le chargement de la scène 3D a échoué.', error)
    this.props.onError(error.message)
  }
  render() {
    if (this.state.failed) return <div className="city-load-error" role="alert"><span>SCÈNE 3D INDISPONIBLE</span><b>La ville n’a pas pu se charger.</b><p>Erreur détectée : {this.state.message}</p><button onClick={() => window.location.reload()}>RECHARGER</button></div>
    return this.props.children
  }
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M5 15 15 5M6 5h9v9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function TurnIcon({ direction }: { direction: 'left' | 'right' }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d={direction === 'left' ? 'M14.5 5 7.5 12l7 7M8 12h10' : 'M9.5 5l7 7-7 7M16 12H6'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function AcademyPath({ stop, openArtifact }: { stop: Stop; openArtifact: (artifact: Artifact) => void }) {
  const milestones = [
    { label: 'Origines', page: 3, copy: 'Qui il est et les expériences qui orientent son regard.' },
    { label: 'Engagements', page: 4, copy: 'Les initiatives et les communautés qui nourrissent sa pratique.' },
    { label: 'Formation', page: 5, copy: 'Le parcours académique et les outils de conception.' },
    { label: 'Pratique', page: 6, copy: 'Les expériences professionnelles, puis le travail en collaboration.' },
  ]
  return <div className="academy-path">
    <div className="path-heading"><span>PARCOURS CHRONOLOGIQUE</span><span>01 — 04</span></div>
    <div className="timeline-list">
      {milestones.map((item, index) => {
        const artifact = stop.pages.find((entry) => entry.page === item.page)
        return <button className="timeline-item" key={item.label} onClick={() => artifact && openArtifact(artifact)}>
          <span className="timeline-index">{String(index + 1).padStart(2, '0')}</span>
          <span className="timeline-rule" />
          <span className="timeline-copy"><b>{item.label}</b><small>{item.copy}</small></span>
          <span className="timeline-page">P. {String(item.page).padStart(2, '0')} ↗</span>
        </button>
      })}
    </div>
    <p className="academy-note">Le campus contient aussi la collaboration et le projet d’école. Choisissez une étape pour ouvrir sa planche originale.</p>
  </div>
}

function CreatorStudio() {
  return <section className="creator-studio" aria-label="Espace TikTok">
    <div className="creator-screen">
      <span className="screen-live"><i /> ESPACE CRÉATEUR</span>
      <span className="screen-play">▶</span>
      <span className="screen-caption">ARCHITECTURE<br /><em>EN MOUVEMENT</em></span>
      <span className="screen-side">KINSHASA · RDC</span>
    </div>
    <div className="creator-copy"><span>LA SCÈNE CENTRALE · TIKTOK</span><b>Un studio ouvert sur l’architecture.</b><p>Un espace à part pour les vidéos, les coulisses et la transmission de la culture architecturale.</p></div>
    <div className="creator-formats"><span>PISTES DE FORMATS</span><div><b>01</b>Une idée d’architecture en 60 secondes</div><div><b>02</b>Du croquis au volume</div><div><b>03</b>Kinshasa, ses lieux et ses usages</div></div>
    <p className="creator-note">Le portfolio ne donne pas encore l’adresse du compte TikTok. Le bouton vers le profil pourra être ajouté dès que tu me l’enverras.</p>
  </section>
}

function Dossier({ stop, close }: { stop: Stop; close: () => void }) {
  const [activeArtifact, setActiveArtifact] = useState<Artifact | undefined>(stop.pages[0])
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    setActiveArtifact(stop.pages[0])
    setExpanded(false)
  }, [stop.id])
  const selectPage = (artifact: Artifact) => setActiveArtifact(artifact)
  return <>
    <aside className={`project-card ${stop.id === 'academy' ? 'project-card--academy' : ''}`} key={stop.id} aria-live="polite">
      <div className="dossier-topline"><span>CHAPITRE {String(stops.findIndex((entry) => entry.id === stop.id) + 1).padStart(2, '0')} / {String(stops.length).padStart(2, '0')}</span><button className="card-close" onClick={close} aria-label="Retour à la ville">×</button></div>
      <p className="card-kind">{stop.kind}</p>
      <h2>{stop.name}</h2>
      <p className="dossier-intro">{stop.description}</p>
      {stop.id === 'academy' && <AcademyPath stop={stop} openArtifact={selectPage} />}
      {stop.id === 'tiktok' && <CreatorStudio />}
      {stop.id !== 'tiktok' && activeArtifact && <div className="artifact-stage">
        <div className="artifact-stage-head"><span>PLANCHE DU PORTFOLIO</span><span>PAGE {String(activeArtifact.page).padStart(2, '0')}</span></div>
        <button className="artifact-image-button" onClick={() => setExpanded(true)} aria-label={`Agrandir : ${activeArtifact.title}`}>
          <img className="artifact-image" src={activeArtifact.src} alt={`${activeArtifact.title}, page ${activeArtifact.page} du portfolio`} />
          <span className="image-zoom">AGRANDIR <ArrowIcon /></span>
        </button>
        <div className="artifact-caption"><b>{activeArtifact.title}</b><span>Planche originale · {activeArtifact.page} / 53</span></div>
      </div>}
      {stop.pages.length > 1 && <div className="artifact-rail" aria-label="Planches de cette section">
        {stop.pages.map((artifact) => <button key={`${artifact.page}-${artifact.title}`} className={`artifact-thumb ${activeArtifact?.page === artifact.page ? 'active' : ''}`} onClick={() => selectPage(artifact)} aria-label={`Afficher ${artifact.title}`}>
          <img src={artifact.src} alt="" loading="lazy" />
          <span>{String(artifact.page).padStart(2, '0')}</span>
        </button>)}
      </div>}
      <div className="dossier-story"><span>À PARCOURIR</span><div>{stop.story.map((item, index) => <span key={item}><b>{String(index + 1).padStart(2, '0')}</b>{item}</span>)}</div></div>
      <div className="card-foot"><span>{stop.detail}</span><a className="book-link" href="https://dokiasi15-lgtm.github.io/portfolio-michelange/" target="_blank" rel="noreferrer">LIVRE COMPLET <ArrowIcon /></a></div>
    </aside>
    {expanded && activeArtifact && <div className="scan-overlay" role="dialog" aria-modal="true" aria-label={activeArtifact.title} onClick={() => setExpanded(false)}>
      <button className="scan-close" onClick={() => setExpanded(false)} aria-label="Fermer l’agrandissement">×</button>
      <img src={activeArtifact.src} alt={`${activeArtifact.title}, page ${activeArtifact.page} du portfolio`} />
      <span>{activeArtifact.title} · PAGE {String(activeArtifact.page).padStart(2, '0')} / 53</span>
    </div>}
  </>
}

function CoverArt() {
  return <div className="cover-art" aria-hidden="true">
    <div className="art-sun" />
    <div className="art-arc art-arc--one" />
    <div className="art-arc art-arc--two" />
    <div className="art-block art-block--one" />
    <div className="art-block art-block--two" />
    <div className="art-ground" />
    <span className="art-caption">KINSHASA<br />04°19′S · 15°19′E</span>
  </div>
}

function App() {
  const [entered, setEntered] = useState(false)
  const [selected, setSelected] = useState<Stop>()
  const [night, setNight] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [cityReady, setCityReady] = useState(false)
  const [sceneError, setSceneError] = useState('')
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const markCityReady = useCallback(() => {
    setLoadingProgress(100)
    setCityReady(true)
  }, [])
  const markSceneError = useCallback((message: string) => {
    setSceneError(message || 'Erreur non précisée par le navigateur')
    setLoadingProgress(100)
    setCityReady(true)
  }, [])
  useEffect(() => {
    const manager = DefaultLoadingManager
    const previousStart = manager.onStart
    const previousProgress = manager.onProgress
    const previousLoad = manager.onLoad
    const previousError = manager.onError
    manager.onStart = (url, loaded, total) => {
      previousStart?.(url, loaded, total)
      setLoadingProgress(Math.round((loaded / total) * 100))
    }
    manager.onProgress = (url, loaded, total) => {
      previousProgress?.(url, loaded, total)
      setLoadingProgress(Math.round((loaded / total) * 100))
    }
    manager.onLoad = () => {
      previousLoad?.()
      setLoadingProgress(100)
    }
    manager.onError = (url) => {
      previousError?.(url)
      markSceneError(`Ressource inaccessible : ${url}`)
    }
    const catchRuntimeFailure = (event: Event) => {
      const detail = event instanceof ErrorEvent ? event.message : (event as PromiseRejectionEvent).reason
      markSceneError(detail instanceof Error ? detail.message : String(detail ?? 'Erreur JavaScript'))
    }
    window.addEventListener('error', catchRuntimeFailure)
    window.addEventListener('unhandledrejection', catchRuntimeFailure)
    return () => {
      manager.onStart = previousStart
      manager.onProgress = previousProgress
      manager.onLoad = previousLoad
      manager.onError = previousError
      window.removeEventListener('error', catchRuntimeFailure)
      window.removeEventListener('unhandledrejection', catchRuntimeFailure)
    }
  }, [markSceneError])
  const choose = (stop: Stop) => setSelected(stop)
  const enterCity = () => {
    setCityReady(false)
    setSceneError('')
    setLoadingProgress(0)
    setEntered(true)
    const playback = audioRef.current?.play()
    if (playback) void playback.then(() => setMusicOn(true)).catch(() => setMusicOn(false))
  }
  const toggleMusic = () => {
    const audio = audioRef.current
    if (!audio) return
    if (musicOn) {
      audio.pause()
      setMusicOn(false)
    } else {
      void audio.play().then(() => setMusicOn(true)).catch(() => setMusicOn(false))
    }
  }
  const navigate = (direction: -1 | 1) => {
    const currentIndex = selected ? stops.findIndex((stop) => stop.id === selected.id) : -1
    const nextIndex = currentIndex < 0
      ? (direction === 1 ? 0 : stops.length - 1)
      : (currentIndex + direction + stops.length) % stops.length
    setSelected(stops[nextIndex])
  }
  const returnToOverview = () => setSelected(undefined)
  const exitCity = () => {
    audioRef.current?.pause()
    if (audioRef.current) audioRef.current.currentTime = 0
    setMusicOn(false)
    setEntered(false)
    setSelected(undefined)
  }
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') returnToOverview()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    const stopAudio = () => {
      audioRef.current?.pause()
      setMusicOn(false)
    }
    const stopWhenHidden = () => {
      if (document.visibilityState !== 'visible') stopAudio()
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopAudio)
    window.addEventListener('blur', stopAudio)
    return () => {
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopAudio)
      window.removeEventListener('blur', stopAudio)
    }
  }, [])
  return <main className={`portfolio ${entered ? 'is-entered' : ''} ${selected ? 'has-selection' : ''}`}>
    <audio ref={audioRef} src={`${import.meta.env.BASE_URL}audio/circe-audio.mp4`} loop preload="none" aria-hidden="true" />
    {!entered && <section className="cover">
      <div className="cover-grain" />
      <header className="cover-header"><span className="brand-mark">M.</span><span>MICHELANGE<br />MATABARO</span><span className="cover-meta">PORTFOLIO D’ARCHITECTURE · 2026</span></header>
      <CoverArt />
      <div className="cover-copy"><span className="cover-line" /><p className="cover-overline">ARCHITECTURE · KINSHASA</p><h1>Michelange<br /><em>Matabaro</em></h1><p className="cover-title">UNE VILLE POUR RACONTER<br />UN PARCOURS ET DES PROJETS.</p>
        <button className="start-button" onClick={enterCity}><span>Entrer dans la ville</span><b><ArrowIcon /></b></button>
      </div>
      <div className="cover-bottom"><span>PORTFOLIO INTERACTIF</span><span>FAITES DÉFILER · CHOISISSEZ UN LIEU</span><span>KINSHASA · RDC</span></div>
    </section>}
    {entered && <>
      <div className="city-canvas"><CityErrorBoundary onError={markSceneError}><Suspense fallback={null}><CityCanvas selected={selected} onSelect={choose} night={night} onReady={markCityReady} /></Suspense></CityErrorBoundary></div>
      <header className="city-top"><button className="wordmark" onClick={exitCity}>MICHELANGE <span>MATABARO</span></button><div className="city-status"><span className="status-dot" /> KINSHASA, RDC <span className="status-separator">/</span> VUE {selected ? 'DE LIEU' : 'DE DESSUS'}</div></header>
      <button className="day-night-toggle" onClick={() => setNight((value) => !value)} aria-pressed={night} aria-label={night ? 'Passer en mode jour' : 'Passer en mode nuit'}><span aria-hidden="true">{night ? '☼' : '☾'}</span>{night ? 'MODE JOUR' : 'MODE NUIT'}</button>
      <button className="music-toggle" onClick={toggleMusic} aria-pressed={musicOn} aria-label={musicOn ? 'Arrêter la musique' : 'Écouter la musique'}><span aria-hidden="true">{musicOn ? 'Ⅱ' : '▶'}</span>{musicOn ? 'MUSIQUE · ARRÊTER' : 'MUSIQUE · ÉCOUTER'}</button>
      <div className="globe-turn-controls" aria-label="Parcourir les lieux">
        <button onClick={() => navigate(-1)} aria-label="Lieu précédent"><TurnIcon direction="left" /><span>PRÉCÉDENT</span></button>
        <button onClick={() => navigate(1)} aria-label="Lieu suivant"><span>SUIVANT</span><TurnIcon direction="right" /></button>
      </div>
      {!selected && <div className="city-intro"><p>PORTFOLIO D’ARCHITECTURE · 2026</p><h1>Une ville,<br /><em>plusieurs récits.</em></h1><span>Choisissez un lieu pour entrer dans son histoire.</span></div>}
      <nav className="district-nav" aria-label="Choisir un lieu dans la ville">{stops.map((stop, index) => <button key={stop.id} className={selected?.id === stop.id ? 'active' : ''} onClick={() => choose(stop)}><span>{String(index + 1).padStart(2, '0')}</span>{stop.name}</button>)}</nav>
      {!selected && <div className="city-legend"><span className="legend-dot" /> ROUTES PIÉTONNES <span className="legend-rule" /> TOUCHEZ UN REPÈRE POUR EXPLORER</div>}
      {selected && <Dossier key={selected.id} stop={selected} close={returnToOverview} />}
      <button className="overview-btn" onClick={returnToOverview}><span aria-hidden="true">⌂</span> VUE DE DESSUS</button>
      {!cityReady && <div className="city-preloader" role="status" aria-live="polite" aria-label={`Chargement de la ville : ${loadingProgress} pour cent`}>
        <div className="preloader-card"><span className="preloader-overline">MICHELANGE MATABARO · KINSHASA</span><h2>La ville prend forme.</h2><p>Préparation du globe, des bâtiments et du paysage.</p><div className="preloader-meter" role="progressbar" aria-label="Chargement de la ville" aria-valuemin={0} aria-valuemax={100} aria-valuenow={loadingProgress}><span style={{ width: `${loadingProgress}%` }} /></div><div className="preloader-caption"><span>CHARGEMENT</span><b>{loadingProgress}%</b></div></div>
      </div>}
      {sceneError && <div className="city-load-error" role="alert"><span>PROBLÈME DE CHARGEMENT</span><b>La ville n’a pas pu s’afficher.</b><p>Erreur détectée : {sceneError}</p><button onClick={() => window.location.reload()}>RECHARGER</button></div>}
    </>}
  </main>
}

export default App
