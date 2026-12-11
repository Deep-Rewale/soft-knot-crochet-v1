import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.jsx'
import { preloadEntryPage } from './routePages.js'

const root = createRoot(document.getElementById('root'))
const app = (
  <StrictMode>
  <Toaster 
    position="top-right"
  reverseOrder={false}
  gutter={12}
  toastOptions={{
    duration: 3500,

    style: {
      background: "#FFFCF8",
      color: "#40312B",
      border: "1px solid #EDE2D7",
      borderRadius: "16px",
      padding: "15px 18px",
      boxShadow:
        "0 8px 24px rgba(64, 49, 43, 0.08), 0 2px 6px rgba(64, 49, 43, 0.04)",
      fontFamily: "inherit",
      fontSize: "14px",
      fontWeight: 500,
      lineHeight: "1.5",
      maxWidth: "360px",
    },

    success: {
      duration: 3000,
      iconTheme: {
        primary: "#718B68",
        secondary: "#FFFFFF",
      },
      style: {
        borderLeft: "3px solid #718B68",
      },
    },

    error: {
      duration: 4000,
      iconTheme: {
        primary: "#BE6258",
        secondary: "#FFFFFF",
      },
      style: {
        borderLeft: "3px solid #BE6258",
      },
    },

    loading: {
      iconTheme: {
        primary: "#B77B60",
        secondary: "#F5E9DE",
      },
    },
  }}
  />
    <App />
  </StrictMode>
)

// Render the direct-entry page as soon as its chunk is ready, without an empty Suspense paint first.
const initialPage = preloadEntryPage(window.location.pathname)
const renderApp = () => root.render(app)
if (initialPage) initialPage.then(renderApp, renderApp)
else renderApp()
