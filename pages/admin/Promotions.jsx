// ...existing code...
import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";

export default function Promotions() {
  const slides = [
    {
      title: "Create Campaign",
      text: "Quickly design and launch a new promotional campaign. Attach audiences, set discounts and preview before publishing.",
      to: "/admin/campaigns/new",
      cta: "Create Campaign",
    },
    {
      title: "Analytics",
      text: "High-level metrics of ongoing campaigns with charts, conversions and ROI insights.",
      to: "/admin/campaigns/analytics",
      cta: "Open Analytics",
    },
    {
      title: "View All Offers",
      text: "Manage offers, schedules and discount rules in a single place.",
      to: "/admin/offers",
      cta: "View Offers",
    },
  ];

  const containerRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [slidesPerView, setSlidesPerView] = useState(1);

  // analytics state
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [offers, setOffers] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [offersError, setOffersError] = useState("");

  // determine slidesPerView responsively
  useEffect(() => {
    const calc = () => {
      const w = window.innerWidth;
      if (w >= 1000) return 3;
      if (w >= 640) return 2;
      return 1;
    };
    const apply = () => {
      setSlidesPerView(calc());
      // clamp index to valid range when layout changes
      setIndex((i) => Math.min(i, Math.max(0, slides.length - calc())));
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  const maxIndex = Math.max(0, slides.length - slidesPerView);

  const next = () => setIndex((i) => (i >= maxIndex ? 0 : i + 1));
  const prev = () => setIndex((i) => (i <= 0 ? maxIndex : i - 1));

  // autoplay
  useEffect(() => {
    const t = setInterval(next, 5000);
    return () => clearInterval(t);
  }, [slidesPerView]); // restart autoplay when layout changes

  // fetch offers (id, category, cost_points)
  const fetchOffers = async () => {
    setOffersError("");
    setLoadingOffers(true);
    try {
      // endpoint may be '/admin/offers' or '/offers' depending on backend routing
      const tryEndpoints = ["/admin/offers", "/offers"];
      let res = null;
      for (const ep of tryEndpoints) {
        try {
          res = await api.get(ep);
          if (res && res.data) break;
        } catch (e) {
          // try next
        }
      }
      if (!res || !res.data) throw new Error("No offers returned from API");
      // assume res.data is array of offers
      setOffers(Array.isArray(res.data) ? res.data : res.data.offers || []);
      setShowAnalytics(true);
    } catch (ex) {
      console.error(
        "Failed to fetch offers:",
        ex?.response?.data || ex.message,
      );
      setOffersError(
        ex?.response?.data?.message || ex.message || "Failed to load offers",
      );
    } finally {
      setLoadingOffers(false);
    }
  };

  const handleOpenAnalytics = () => {
    // If already loaded, just show. Otherwise fetch.
    if (offers.length) {
      setShowAnalytics(true);
      return;
    }
    fetchOffers();
  };

  // styles: horizontal track, responsive slide width
  const trackStyle = {
    display: "flex",
    transition: "transform 400ms ease",
    transform: `translateX(-${index * (100 / slidesPerView)}%)`,
  };
  const slideStyle = {
    flex: `0 0 ${100 / slidesPerView}%`,
    padding: 12,
    boxSizing: "border-box",
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <h2 style={{ margin: 0 }}>Promotions</h2>
        <div className="flex">
          <button
            className="button"
            onClick={prev}
            aria-label="Previous slide"
            style={{ padding: "8px 10px" }}
          >
            Prev
          </button>
          <button
            className="button"
            onClick={next}
            aria-label="Next slide"
            style={{ padding: "8px 10px" }}
          >
            Next
          </button>
        </div>
      </div>

      <div ref={containerRef} style={{ overflow: "hidden", width: "100%" }}>
        <div style={trackStyle}>
          {slides.map((s, i) => (
            <div key={s.title} style={slideStyle}>
              <div
                className="card"
                style={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <h3 style={{ marginTop: 0 }}>{s.title}</h3>
                  <p style={{ color: "#475569" }}>{s.text}</p>
                </div>
                <div style={{ marginTop: 12 }}>
                  {s.title === "Analytics" ? (
                    // Open analytics as inline panel (fetch offers)
                    <button className="button" onClick={handleOpenAnalytics}>
                      {s.cta}
                    </button>
                  ) : (
                    <Link className="button" to={s.to}>
                      {s.cta}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 8,
          marginTop: 12,
        }}
      >
        {Array.from({ length: maxIndex + 1 }).map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            aria-label={`Go to slide ${i + 1}`}
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              border: "none",
              background: i === index ? "#0b5ed7" : "#e6eefc",
              cursor: "pointer",
            }}
          />
        ))}
      </div>

      {/* Analytics panel: displays id, category, cost_points */}
      {showAnalytics && (
        <div style={{ marginTop: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <h3 style={{ margin: 0 }}>Offers Analytics</h3>
            <div className="flex">
              <button
                className="button"
                onClick={() => {
                  setShowAnalytics(false);
                }}
                style={{ padding: "6px 10px" }}
              >
                Close
              </button>
              <button
                className="button"
                onClick={fetchOffers}
                style={{ padding: "6px 10px", marginLeft: 8 }}
                disabled={loadingOffers}
              >
                {loadingOffers ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          <div className="card" style={{ padding: 12 }}>
            {loadingOffers ? (
              <div>Loading offers...</div>
            ) : offersError ? (
              <div className="error">{offersError}</div>
            ) : offers.length === 0 ? (
              <div>No offers found.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr
                      style={{
                        textAlign: "left",
                        borderBottom: "1px solid #e6eefc",
                      }}
                    >
                      <th style={{ padding: "8px 6px" }}>ID</th>
                      <th style={{ padding: "8px 6px" }}>Category</th>
                      <th style={{ padding: "8px 6px" }}>Cost Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {offers.map((o) => (
                      <tr
                        key={o.id}
                        style={{ borderBottom: "1px solid #f1f5f9" }}
                      >
                        <td
                          style={{ padding: "10px 6px", verticalAlign: "top" }}
                        >
                          {o.id}
                        </td>
                        <td
                          style={{ padding: "10px 6px", verticalAlign: "top" }}
                        >
                          {o.category}
                        </td>
                        <td
                          style={{ padding: "10px 6px", verticalAlign: "top" }}
                        >
                          {o.cost_points ?? o.costPoints ?? o.cost}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
// ...existing code...
