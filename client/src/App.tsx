
import { Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Pricing from './pages/Pricing'
import Projects from './pages/Projects'
import MyProjects from './pages/MyProjects'
import Preview from './pages/Preview'
import Community from './pages/Community'
import View from './pages/View'
import Navbar from './components/Navbar'
import { Toaster } from 'sonner'
import AuthPage from './pages/auth/AuthPage'
import Settings from './pages/Settings'
import Loading from './pages/Loading'
import Templates from './pages/Templates'
import AiAssistant from './pages/AiAssistant'
import Deploy from './pages/Deploy'
const App = () => {

  const { pathname } = useLocation()

  const hideNavbar = pathname.startsWith('/projects/') && pathname !== '/projects'
                      || pathname.startsWith('/view/')
                      || pathname.startsWith('/preview/') 

  return (
    <div>
    <Toaster />
      {!hideNavbar && <Navbar />} 
      
      <Routes>
        <Route path='/' element={<Home />} />
        
        <Route path='/pricing' element={<Pricing />} />
        <Route path='/projects/:projectId' element={<Projects />} />
        <Route path='/projects' element={<MyProjects />} />
        <Route path='/preview/:projectId' element={<Preview />} />
        <Route path='/preview/:projectId/:versionId' element={<Preview />} />
        <Route path='/community' element={<Community />} />
        <Route path='/templates' element={<Templates />} />
        <Route path='AiAssistant' element={<AiAssistant />} />
        <Route path='deploy' element={<Deploy />} />
        <Route path='/view/:projectId' element={<View />} />
        <Route path="/auth/:pathname" element={<AuthPage />} />
        <Route path="/account/settings" element={<Settings />} />
        <Route path='/loading' element={<Loading />}/>
      </Routes>
    </div>
  )
}

export default App
