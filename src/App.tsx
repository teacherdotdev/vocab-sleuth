import { useEffect } from 'react'
import { useRoute } from './hooks/useRoute'
import { pageMeta } from './pageMeta'
import { GamePage } from './pages/GamePage'
import { WordListPage } from './pages/WordListPage'
import { AboutPage } from './pages/AboutPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { MyListsPage } from './pages/MyListsPage'

function App() {
  const route = useRoute()
  useEffect(() => {
    document.title = pageMeta(route).title
  }, [route])
  if (route === '/words') return <WordListPage />
  if (route === '/about') return <AboutPage />
  if (route === '/privacy') return <PrivacyPage />
  if (route === '/my-lists') return <MyListsPage />
  return <GamePage />
}

export default App
