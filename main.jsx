// src/main.jsx or src/index.jsx

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css'; // Optional: your global CSS
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CartProvider} from './stores/context/CartContext.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
<BrowserRouter> 
  <React.StrictMode>
    <CartProvider> 
    <App />
    </CartProvider>
  </React.StrictMode>
</BrowserRouter>
);
