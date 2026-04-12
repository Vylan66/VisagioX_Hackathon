import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import DevPage from './components/DevPage.jsx'
import ModeratorApp from './components/ModeratorApp.jsx'
import './index.css'

const params      = new URLSearchParams(window.location.search)
const isDev       = params.has('dev')
const isModerator = params.has('moderator')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isModerator ? <ModeratorApp /> : isDev ? <DevPage /> : <App />}
  </React.StrictMode>,
)
