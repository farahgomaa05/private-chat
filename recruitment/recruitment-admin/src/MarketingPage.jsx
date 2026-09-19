import { useEffect, useState } from "react";
import MarketingCalendar from "./MarketingCalendar";

const API_URL = import.meta.env.VITE_API_URL || "";

function normaliseProduct(row) {
  return {
    id: row?.["Product ID"] || row?.id || "",
    name: row?.Name || row?.name || "",
    description: row?.Description || row?.description || "",
    price: row?.Price || row?.price || "",
    imageUrl: row?.["Image URL"] || row?.imageUrl || "",
  };
}

function normaliseAd(row) {
  return {
    id: row?.["Ad ID"] || row?.id || "",
    productName: row?.["Product Name"] || row?.productName || "",
    headline: row?.Headline || row?.headline || "",
    budget: row?.Budget || row?.budget || "",
    status: row?.Status || row?.status || "Unknown",
    publishedAt: row?.["Published At"] || row?.publishedAt || "",
    adLink: row?.["Ad Link"] || row?.adLink || "",
  };
}

const emptyCopy = {
  headline: "",
  primaryText: "",
  description: "",
  callToAction: "Shop Now",
};

const emptyAudience = {
  ageMin: "18",
  ageMax: "65",
  gender: "All",
  location: "",
  interests: "",
};

export default function MarketingPage() {
  const [activeTab, setActiveTab] = useState("calendar");

  return (
    <>
      <div className="marketing-tabs">
        <button
          type="button"
          className={`nav-item marketing-tab ${
            activeTab === "calendar" ? "active" : ""
          }`}
          onClick={() => setActiveTab("calendar")}
        >
          Content calendar
        </button>

        <button
          type="button"
          className={`nav-item marketing-tab ${
            activeTab === "ads" ? "active" : ""
          }`}
          onClick={() => setActiveTab("ads")}
        >
          Ad campaigns
        </button>
      </div>

      {activeTab === "calendar" ? <MarketingCalendar /> : <AdCampaigns />}
    </>
  );
}

function AdCampaigns() {
  const [products, setProducts] = useState([]);
  const [ads, setAds] = useState([]);
  const [loadingAds, setLoadingAds] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [copy, setCopy] = useState(emptyCopy);
  const [budget, setBudget] = useState("20");
  const [audience, setAudience] = useState(emptyAudience);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    loadProducts();
    loadAds();
  }, []);

  async function loadProducts() {
    if (!API_URL) return;

    try {
      const response = await fetch(`${API_URL}/products`);
      if (!response.ok) throw new Error(`Server returned ${response.status}.`);
      const data = await response.json();
      const rows = Array.isArray(data) ? data : [];
      setProducts(rows.map(normaliseProduct));
    } catch (requestError) {
      console.error("Product loading error:", requestError);
    }
  }

  async function loadAds() {
    setLoadingAds(true);

    try {
      if (!API_URL) {
        setAds([]);
        return;
      }

      const response = await fetch(`${API_URL}/marketing/ads`);
      if (!response.ok) throw new Error(`Server returned ${response.status}.`);
      const data = await response.json();
      const rows = Array.isArray(data) ? data : [];
      setAds(rows.map(normaliseAd));
    } catch (requestError) {
      console.error("Ad list loading error:", requestError);
      setAds([]);
    } finally {
      setLoadingAds(false);
    }
  }

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  async function handleGenerateCopy() {
    if (!selectedProduct) {
      setError("Pick a product first.");
      return;
    }

    setGenerating(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`${API_URL}/marketing/generate-copy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          "Product Name": selectedProduct.name,
          Description: selectedProduct.description,
          Price: selectedProduct.price,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}.`);
      }

      const data = await response.json();

      setCopy({
        headline: data?.headline || "",
        primaryText: data?.primaryText || "",
        description: data?.description || "",
        callToAction: data?.callToAction || "Shop Now",
      });
    } catch (requestError) {
      console.error("Ad copy generation error:", requestError);
      setError(
        "Could not generate ad copy. The AI copy workflow may not be configured yet."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handlePublish() {
    if (!selectedProduct) {
      setError("Pick a product first.");
      return;
    }

    if (!copy.headline.trim()) {
      setError("Generate or write ad copy before publishing.");
      return;
    }

    const confirmed = window.confirm(
      `This will publish a real, live Meta ad for "${selectedProduct.name}" with a budget of $${budget}/day, spending real money immediately. Continue?`
    );

    if (!confirmed) return;

    setPublishing(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`${API_URL}/marketing/publish-ad`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          "Product Name": selectedProduct.name,
          "Image URL": selectedProduct.imageUrl,
          Headline: copy.headline,
          "Primary Text": copy.primaryText,
          Description: copy.description,
          "Call To Action": copy.callToAction,
          Budget: budget,
          "Age Min": audience.ageMin,
          "Age Max": audience.ageMax,
          Gender: audience.gender,
          Location: audience.location,
          Interests: audience.interests,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}.`);
      }

      setSuccessMessage("Ad published and is now live.");
      setCopy(emptyCopy);
      setSelectedProductId("");
      loadAds();
    } catch (requestError) {
      console.error("Ad publish error:", requestError);
      setError(
        "The ad could not be published. The Meta publishing workflow may not be configured yet."
      );
    } finally {
      setPublishing(false);
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Company marketing</p>
          <h1>Marketing</h1>
          <p className="subtitle">
            Generate ad copy for a product and publish it as a live Meta ad.
          </p>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}
      {successMessage && (
        <div className="alert alert-success">{successMessage}</div>
      )}

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="toolbar">
          <div>
            <h2>Create an ad</h2>
            <p>Pick a product, generate copy, then review and publish.</p>
          </div>
        </div>

        <div className="marketing-form">
          <div className="detail-section">
            <h3>Product & budget</h3>

            <div className="form-grid">
              <label className="form-field">
                <span>Product</span>
                <select
                  value={selectedProductId}
                  onChange={(event) =>
                    setSelectedProductId(event.target.value)
                  }
                >
                  <option value="">Select a product...</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>Daily budget (USD)</span>
                <input
                  type="number"
                  min="1"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                />
              </label>
            </div>

            <button
              type="button"
              className="refresh-button"
              style={{ marginTop: 16 }}
              onClick={handleGenerateCopy}
              disabled={generating || !selectedProductId}
            >
              {generating ? "Generating..." : "Generate ad copy with AI"}
            </button>
          </div>

          <div className="detail-section">
            <h3>Ad copy</h3>

            <div className="form-grid">
              <label className="form-field">
                <span>Headline</span>
                <input
                  type="text"
                  value={copy.headline}
                  onChange={(event) =>
                    setCopy({ ...copy, headline: event.target.value })
                  }
                />
              </label>

              <label className="form-field">
                <span>Call to action</span>
                <select
                  value={copy.callToAction}
                  onChange={(event) =>
                    setCopy({ ...copy, callToAction: event.target.value })
                  }
                >
                  <option>Shop Now</option>
                  <option>Learn More</option>
                  <option>Sign Up</option>
                  <option>Get Offer</option>
                  <option>Contact Us</option>
                </select>
              </label>
            </div>

            <label className="form-field" style={{ marginTop: 15 }}>
              <span>Primary text</span>
              <textarea
                className="form-textarea"
                rows={3}
                value={copy.primaryText}
                onChange={(event) =>
                  setCopy({ ...copy, primaryText: event.target.value })
                }
              />
            </label>

            <label className="form-field" style={{ marginTop: 15 }}>
              <span>Description</span>
              <input
                type="text"
                value={copy.description}
                onChange={(event) =>
                  setCopy({ ...copy, description: event.target.value })
                }
              />
            </label>
          </div>

          <div className="detail-section">
            <h3>Audience</h3>

            <div className="form-grid">
              <label className="form-field">
                <span>Age min</span>
                <input
                  type="number"
                  min="13"
                  max="65"
                  value={audience.ageMin}
                  onChange={(event) =>
                    setAudience({ ...audience, ageMin: event.target.value })
                  }
                />
              </label>

              <label className="form-field">
                <span>Age max</span>
                <input
                  type="number"
                  min="13"
                  max="65"
                  value={audience.ageMax}
                  onChange={(event) =>
                    setAudience({ ...audience, ageMax: event.target.value })
                  }
                />
              </label>

              <label className="form-field">
                <span>Gender</span>
                <select
                  value={audience.gender}
                  onChange={(event) =>
                    setAudience({ ...audience, gender: event.target.value })
                  }
                >
                  <option>All</option>
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </label>

              <label className="form-field">
                <span>Location</span>
                <input
                  type="text"
                  placeholder="e.g. Saudi Arabia"
                  value={audience.location}
                  onChange={(event) =>
                    setAudience({ ...audience, location: event.target.value })
                  }
                />
              </label>

              <label className="form-field">
                <span>Interests (comma separated)</span>
                <input
                  type="text"
                  placeholder="e.g. Fitness, Technology"
                  value={audience.interests}
                  onChange={(event) =>
                    setAudience({
                      ...audience,
                      interests: event.target.value,
                    })
                  }
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            className="refresh-button marketing-publish-button"
            onClick={handlePublish}
            disabled={publishing}
          >
            {publishing ? "Publishing..." : "Publish ad (goes live immediately)"}
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="toolbar">
          <div>
            <h2>Published ads</h2>
            <p>
              {ads.length} ad{ads.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {loadingAds ? (
          <div className="empty-state">Loading ads...</div>
        ) : ads.length === 0 ? (
          <div className="empty-state">No ads published yet.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Headline</th>
                  <th>Budget</th>
                  <th>Status</th>
                  <th>Published</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>

              <tbody>
                {ads.map((ad) => (
                  <tr key={ad.id}>
                    <td>{ad.productName}</td>
                    <td>{ad.headline}</td>
                    <td>{ad.budget}</td>
                    <td>
                      <span className="status status-shortlisted">
                        {ad.status}
                      </span>
                    </td>
                    <td>{ad.publishedAt}</td>
                    <td>
                      {ad.adLink && (
                        <a
                          className="view-button"
                          href={ad.adLink}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
