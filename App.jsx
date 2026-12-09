import React from "react";
import { Routes, Route } from "react-router-dom";
import "./App.css";

// Pages
import Landpage from "./stores/pages/Landpage";
import Kidspage from "./stores/pages/Kidspage";
import Menspage from "./stores/pages/Menspage";
import Womenspage from "./stores/pages/Womenspage";
import Beautypage from "./stores/pages/Beautypage";
import Jwellerypage from "./stores/pages/Jwellerypage";
import Watchespage from "./stores/pages/Watchespage";
import SearchResults from "./stores/pages/SearchResults";

// Single product pages
import Kidssingle from "./singles/Kidssingle";
import Menssingle from "./singles/Menssingle";
import Womenssingle from "./singles/Womenssingle";
import Watchessingle from "./singles/Watchessingle";
import Jewelrysingle from "./singles/Jewelrysingle";
import Beautysingle from "./singles/Beautysingle";

// Cart & Orders
import Usercart from "./stores/Usercart";
import MyOrders from "./stores/pages/MyOrders";

// Auth
import SignIn from "./stores/pages/SignIn";
import SignUp from "./stores/pages/SignUp";
import ProtectedRoute from "./stores/components/ProtectedRoute";

// Context
import { CartProvider } from "./stores/context/CartContext";

// Admin
import AdminDashboard from "./stores/pages/AdminDashboard";
import AdminProducts from "./stores/pages/AdminProducts";
import Notifications from "./stores/pages/Notifications";

const App = () => {
  const role = localStorage.getItem("role"); // read role from localStorage

  return (
    <CartProvider>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<Landpage />} />
        <Route path="/kids" element={<Kidspage />} />
        <Route path="/mens" element={<Menspage />} />
        <Route path="/womens" element={<Womenspage />} />
        <Route path="/beauty" element={<Beautypage />} />
        <Route path="/jewelry" element={<Jwellerypage />} />
        <Route path="/watches" element={<Watchespage />} />

        {/* Search results */}
        <Route path="/search" element={<SearchResults />} />

        {/* Single Product Pages */}
        <Route path="/kids/:id" element={<Kidssingle />} />
        <Route path="/mens/:id" element={<Menssingle />} />
        <Route path="/womens/:id" element={<Womenssingle />} />
        <Route path="/watches/:id" element={<Watchessingle />} />
        <Route path="/jewelry/:id" element={<Jewelrysingle />} />
        <Route path="/beauty/:id" element={<Beautysingle />} />

        {/* Protected Routes */}
        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <Usercart />
            </ProtectedRoute>
          }
        />
        <Route
          path="/myorders"
          element={
            <ProtectedRoute>
              <MyOrders />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminProducts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />
        {/* Auth Pages */}
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
      </Routes>
    </CartProvider>
  );
};

export default App;
