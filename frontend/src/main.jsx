import React from 'react';
import ReactDOM from 'react-dom/client';

// Bootstrap CSS + Icons en premier pour que les variables et styles globaux du thème prévalent
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// Styles globaux et tokens de thème
import './index.css';

import { ThemeProvider } from './context/ThemeContext.jsx';
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
