import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import DevPage from './components/DevPage.jsx'
import './index.css'

const isDev = new URLSearchParams(window.location.search).has('dev')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isDev ? <DevPage /> : <App />}
  </React.StrictMode>,
)
