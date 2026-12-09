// src/stores/Usercart.jsx
import React, { useState } from "react";
import { useCart } from "../stores/context/CartContext";
import Navbar from "./components/Navbar";

function getUserIdFromToken() {
  const token = localStorage.getItem("token");
  console.log("Token being sent:", token); // ✅ Debug token
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    return payload.id || payload.user_id || null;
  } catch (e) {
    console.error("Failed to decode token", e);
    return null;
  }
}

const Usercart = () => {
  const { cartItems, addToCart, removeFromCart, clearCart } = useCart();
  const [loading, setLoading] = useState(false);

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) {
      alert("Your cart is empty. Add some products before placing an order.");
      return;
    }

    const userId = getUserIdFromToken();
    if (!userId) {
      alert("Please sign in to place an order.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please sign in to place an order.");
      return;
    }

    try {
      setLoading(true);

      // ✅ Compute total amount
      const totalAmount = cartItems.reduce(
        (sum, item) => sum + Number(item.price) * Number(item.quantity),
        0
      );

      console.log("Sending order request with:", {
        items: cartItems,
        total_amount: totalAmount,
      });

      const res = await fetch("http://localhost:5000/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`, // ✅ Always send token
        },
        body: JSON.stringify({ items: cartItems, total_amount: totalAmount }),
      });

      const data = await res.json();
      console.log("Order API response:", data); // ✅ Debug API response

      if (!res.ok) {
        console.error("Order error:", data);
        alert(data.error || data.message || "Failed to place order");
        return;
      }

      alert(data.message || "Order placed successfully!");
      clearCart(); // ✅ Clear cart after success
    } catch (err) {
      console.error("Error placing order:", err);
      alert("Something went wrong while placing the order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cart-container">
      <Navbar />
      {cartItems.length === 0 ? (
        <h2 className="empty-cart">Your cart is empty.</h2>
      ) : (
        <>
          {cartItems.map((item) => (
            <div key={`${item.product_id}-${item.category}`} className="cart-item">
              <div className="cart-image">
                <img src={item.image} alt={item.name} />
              </div>
              <div className="cart-info">
                <h3>{item.name}</h3>
                <p>
                  <strong>Price:</strong> ₹{Number(item.price).toFixed(2)}
                </p>
                <p>
                  <strong>Quantity:</strong> {item.quantity}
                </p>
                <div className="cart-actions">
                  <button className="cart-btn add" onClick={() => addToCart(item)}>
                    +
                  </button>
                  <button
                    className="cart-btn remove"
                    onClick={() => removeFromCart(item)}
                  >
                    - Remove
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* ✅ Place order button outside item loop */}
          <div className="order-summary">
            <h3>
              Total: ₹
              {cartItems
                .reduce(
                  (sum, item) => sum + Number(item.price) * Number(item.quantity),
                  0
                )
                .toFixed(2)}
            </h3>
            <button
              className="place-order-btn"
              onClick={handlePlaceOrder}
              disabled={loading}
            >
              {loading ? "Placing..." : "Place Order"}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Usercart;
