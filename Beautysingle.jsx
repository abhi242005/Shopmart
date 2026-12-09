import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../stores/components/Navbar';
import { useCart } from '../stores/context/CartContext';

const API_BASE = "http://localhost:5000";

const Beautysingle = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [prod, setProd] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${API_BASE}/api/beauty/${id}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error('Product not found');
        }
        return res.json();
      })
      .then((data) => setProd(data))
      .catch((err) => console.error("Error fetching product:", err));
  }, [id]);

  const handleAddToCart = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please sign in to add items to cart");
      navigate("/signin");
      return;
    }
    addToCart(prod);
  };

  // Notify me on price drop
  const handleNotify = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please sign in to request price alerts");
      navigate("/signin");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/alerts/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ product_id: prod.id || prod.product_id })
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Failed to save alert");
      alert(body.message || "Alert request saved");
    } catch (err) {
      console.error("Notify error:", err);
      alert(err.message || "Something went wrong");
    }
  };

  if (!prod) {
    return (
      <>
        <Navbar />
        <div className="loading">Loading...</div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className='indi_page'>
        <div className="indi_img">
          <img src={prod.image} alt={prod.name} />
        </div>
        <div className="indi_name">
          <h2>{prod.name}</h2>
        </div>
        <div className="indi_price">
          <h3>₹{prod.price}</h3>
        </div>
        <div className="indi_des">
          <h3>{prod.description}</h3>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={handleAddToCart}>Add to cart</button>
          <button onClick={handleNotify}>Notify me on price drop</button>
        </div>
      </div>
    </>
  );
};

export default Beautysingle;
