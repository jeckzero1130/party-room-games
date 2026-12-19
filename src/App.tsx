import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { DialogHost } from './components/Dialog'
import Home from './pages/Home'
import Members from './pages/Members'
import TeamBuild from './pages/TeamBuild'
import GameSelect from './pages/GameSelect'
import TopicSelect from './pages/TopicSelect'
import Play from './pages/Play'
import Result from './pages/Result'
import History from './pages/History'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="members" element={<Members />} />
          <Route path="teams" element={<TeamBuild />} />
          <Route path="games" element={<GameSelect />} />
          <Route path="topic/:game" element={<TopicSelect />} />
          <Route path="play" element={<Play />} />
          <Route path="result" element={<Result />} />
          <Route path="history" element={<History />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <DialogHost />
    </HashRouter>
  )
}
