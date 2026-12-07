import React from 'react';
import { createRoot } from 'react-dom/client';
import { OrdersApp } from './orders-app.jsx';
import './dashboard-theme.css';
import './main.css';

createRoot(document.getElementById('root')).render(<OrdersApp />);
