import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MainLayout from "./layouts/MainLayout"
import Home from "./pages/Home"
import Products from './pages/Products'
import ProductDetails from './pages/ProductDetails'
import Register from './pages/Register'
import Login from './pages/Login'
import { Cart } from './pages/Cart'
import Checkout from './pages/Checkout'
import Orders from './pages/Orders'
import AdminLayout from "./pages/admin/AdminLayout"
import Categories from './pages/admin/Categories'
import Dashboard from "./pages/admin/Dashboard"
import Order from "./pages/admin/Orders"
import Product from "./pages/admin/Products"
import VerifyOTP from './pages/VerifyOTP'
import LoginVerifyOTP from './pages/LoginVerifyOTP'
import ForgetPassword from './pages/ForgetPassword'
import PaymentTest from './pages/PaymentTest'
import  AuthProvider  from './context/AuthProvider'
import Profile from './pages/Profile'
import Addresses from './pages/Addresses'
import CategoryProducts from './pages/CategoryProducts'
import CategoriesPage from './pages/CategoriesPage'
import AdminRoute from './pages/admin/AdminRoute'
import ScrollToTop from './components/common/ScrollToTop'

const App = () => {
  return (
    
    <AuthProvider >
    <BrowserRouter>
    <ScrollToTop />
     <Routes>
      <Route path='/' element={<MainLayout />} >
      <Route index element={<Home />} />
      <Route path='/products' element={<Products />}/>
      <Route path='/product/:slug' element={<ProductDetails />} />
      <Route path='/cart' element={<Cart />} />
      <Route path='/checkout' element={<Checkout />} />
      <Route path='/orders' element={<Orders />} />
      <Route path='/forget-password' element={<ForgetPassword />} />
      <Route path='/payment-test' element={<PaymentTest />} />
      <Route path='/profile' element={<Profile />} />
      <Route path='/addresses' element={<Addresses />} />
      <Route path='/categories' element={<CategoriesPage />} />
      <Route path="/categories/:id" element={<CategoryProducts />} />
      </Route>
      <Route path='/login' element={<Login />} />
       <Route path='/register' element={<Register />} />
       <Route path='/verify-otp' element={<VerifyOTP/>} />
      <Route path='/login-verify-otp' element={<LoginVerifyOTP />} />
       {/* admin routes */}
       <Route element={<AdminRoute />}>
      
       <Route path='/admin' element={<AdminLayout />}>
       <Route index element={<Dashboard />} />
       <Route path='categories' element={<Categories />} />
       <Route path='products' element={<Product />} />
       <Route path='orders' element={<Order />} />
       </Route>
       </Route>
  
     
     </Routes>
    </BrowserRouter>
    </AuthProvider>
  )
}

export default App