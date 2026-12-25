import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { BrowserRouter } from 'react-router-dom';
import {Provider} from "react-redux"
import rootReducer from './reducer';
import {configureStore} from '@reduxjs/toolkit'
import { Toaster } from 'react-hot-toast';
import { axiosInstance } from './services/apiconnector';
import { clearSession } from './services/operations/authAPI';
import { storeValue } from './utils/sessionStorage';

const store = configureStore({
  reducer:rootReducer
})

let previousState = store.getState();
store.subscribe(() => {
  const state = store.getState();
  if (state.auth.token !== previousState.auth.token) storeValue("token", state.auth.token);
  if (state.profile.user !== previousState.profile.user) storeValue("user", state.profile.user);
  if (state.cart.cart !== previousState.cart.cart) {
    storeValue("cart", state.cart.cart.length ? state.cart.cart : null);
    storeValue("total", null);
    storeValue("totalItems", null);
  }
  previousState = state;
});

axiosInstance.interceptors.response.use(undefined, (error) => {
  const token = store.getState().auth.token;
  if (token && error.response?.status === 401 &&
    error.config?.headers?.Authorization === `Bearer ${token}`) {
    store.dispatch(clearSession());
  }
  return Promise.reject(error);
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>

    <Provider store={store}>


    <BrowserRouter>
       
       
        <App />
    
    <Toaster/>
    
    </BrowserRouter>


    </Provider>
    
    
  </React.StrictMode>
);

