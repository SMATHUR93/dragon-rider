import React from 'react'
import ReactDOM from 'react-dom/client'
import { GameProvider } from './context/GameContext'
import { VehicleProvider } from './context/VehicleContext'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <GameProvider>
    <VehicleProvider>
      <App />
    </VehicleProvider>
  </GameProvider>
)
