import React from 'react'
import Navbar from "../components/common/Navbar"
import Footer from "../components/common/Footer"
import { matchPath, Outlet, useLocation } from "react-router-dom"
import "../components/common/shoppingTheme.css"

const MainLayout = () => {
  const { pathname } = useLocation()
  const home = pathname === "/"
  const categories = matchPath("/categories", pathname)
  const collection = matchPath("/categories/:id", pathname)
  const cart = matchPath("/cart", pathname)
  const checkout = matchPath("/checkout", pathname)
  const profile = matchPath("/profile", pathname)
  const orders = matchPath("/orders", pathname)
  const addresses = matchPath("/addresses", pathname)
  return (
   <>
    <Navbar surface={home ? "home" : categories ? "categories" : collection ? "collection" : cart ? "cart" : checkout ? "checkout" : profile ? "profile" : orders ? "orders" : addresses ? "addresses" : "products"} />
   <main>
    <Outlet />
   </main>
    <Footer reveal={home} />
   </>
  )
}

export default MainLayout
