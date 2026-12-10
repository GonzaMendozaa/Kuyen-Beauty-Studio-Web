import { StrictMode } from 'react'
import { MotionConfig } from 'motion/react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AppPanel } from './panel/AppPanel.tsx'

// Dos aplicaciones, un mismo código: VITE_APP=panel genera el panel del estudio; por defecto, la web de clientas.
const esPanel = import.meta.env.VITE_APP === 'panel'
if (esPanel) document.title = 'Küyen · Panel del estudio'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* quien tenga activado "reducir movimiento" ve todo quieto */}
    <MotionConfig reducedMotion="user">{esPanel ? <AppPanel /> : <App />}</MotionConfig>
  </StrictMode>,
)
