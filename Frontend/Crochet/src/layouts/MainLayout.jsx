import React from 'react'
import Navbar from "../components/common/Navbar"
import Footer from "../components/common/Footer"
import { matchPath, Outlet, useLocation } from "react-router-dom"

const MainLayout = () => {
  const { pathname } = useLocation()
  const home = pathname === "/"
  const products = matchPath("/products", pathname)
  return (
   <>
    <Navbar surface={home ? "home" : products ? "products" : undefined} />
   <main>
    <Outlet />
   </main>
    <Footer reveal={home} />
   </>
  )
}

export default MainLayout
