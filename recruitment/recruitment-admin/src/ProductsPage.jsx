import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "";

const mockProducts = [
  {
    id: "PROD-1001",
    name: "Sample Product",
    description: "A demo product shown while the backend isn't connected.",
    price: "199",
    imageUrl: "",
  },
];

function generateProductId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `prod_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normaliseProduct(row) {
  return {
    id: row?.["Product ID"] || row?.id || generateProductId(),
    name: row?.Name || row?.name || "",
    description: row?.Description || row?.description || "",
    price: row?.Price || row?.price || "",
    imageUrl: row?.["Image URL"] || row?.imageUrl || "",
  };
}

const emptyForm = { name: "", description: "", price: "", imageUrl: "" };

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      if (!API_URL) {
        setProducts(mockProducts);
        return;
      }

      const response = await fetch(`${API_URL}/products`);

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}.`);
      }

      const data = await response.json();
      const rows = Array.isArray(data) ? data : [];

      setProducts(rows.map(normaliseProduct));
    } catch (requestError) {
      console.error("Product loading error:", requestError);
      setError(
        "Could not load live product data. Demo information is being shown."
      );
      setProducts(mockProducts);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(product) {
    setEditingId(product.id);
    setShowCreateForm(false);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      imageUrl: product.imageUrl,
    });
  }

  function startCreate() {
    setEditingId(null);
    setShowCreateForm(true);
    setForm(emptyForm);
  }

  function cancelForm() {
    setEditingId(null);
    setShowCreateForm(false);
    setForm(emptyForm);
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Enter a product name.");
      return;
    }

    setSaving(true);
    setError("");

    const productId = editingId || generateProductId();

    try {
      if (API_URL) {
        const response = await fetch(
          `${API_URL}/products/${editingId ? "update" : "create"}`,
          {
            method: editingId ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              "Product ID": productId,
              Name: form.name,
              Description: form.description,
              Price: form.price,
              "Image URL": form.imageUrl,
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}.`);
        }
      }

      if (editingId) {
        setProducts((current) =>
          current.map((product) =>
            product.id === editingId
              ? { ...product, ...form, id: editingId }
              : product
          )
        );
      } else {
        setProducts((current) => [
          { ...form, id: productId },
          ...current,
        ]);
      }

      cancelForm();
    } catch (requestError) {
      console.error("Product save error:", requestError);
      setError(
        "The product could not be saved. The Products workflow may not be configured yet."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Company catalogue</p>
          <h1>Products</h1>
          <p className="subtitle">
            Manage the products you advertise from the Marketing page.
          </p>
        </div>

        <button type="button" className="refresh-button" onClick={startCreate}>
          + Add product
        </button>
      </header>

      {error && <div className="alert">{error}</div>}

      {(showCreateForm || editingId) && (
        <section className="panel placeholder-panel" style={{ marginBottom: 24 }}>
          <h2>{editingId ? "Edit product" : "New product"}</h2>

          <form onSubmit={handleSave}>
            <div className="form-grid">
              <label className="form-field">
                <span>Name</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </label>

              <label className="form-field">
                <span>Price</span>
                <input
                  type="text"
                  placeholder="e.g. 199 SAR"
                  value={form.price}
                  onChange={(event) =>
                    setForm({ ...form, price: event.target.value })
                  }
                />
              </label>

              <label className="form-field">
                <span>Image URL</span>
                <input
                  type="text"
                  placeholder="https://..."
                  value={form.imageUrl}
                  onChange={(event) =>
                    setForm({ ...form, imageUrl: event.target.value })
                  }
                />
              </label>
            </div>

            <label className="form-field" style={{ marginTop: 15 }}>
              <span>Description</span>
              <textarea
                rows={4}
                style={{
                  padding: "10px 12px",
                  borderRadius: 9,
                  border: "1px solid #d9dfdb",
                  fontFamily: "inherit",
                  fontSize: "inherit",
                }}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </label>

            <div className="candidate-card-actions" style={{ marginTop: 18 }}>
              <button
                type="submit"
                className="view-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save product"}
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={cancelForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel">
        <div className="toolbar">
          <div>
            <h2>Product catalogue</h2>
            <p>
              {products.length} product{products.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            No products yet. Add one to start creating ads for it.
          </div>
        ) : (
          <div className="candidate-grid">
            {products.map((product) => (
              <article className="candidate-card" key={product.id}>
                {product.imageUrl && (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    style={{
                      width: "100%",
                      height: 140,
                      objectFit: "cover",
                      borderRadius: 10,
                      marginBottom: 14,
                    }}
                  />
                )}

                <h3>{product.name}</h3>

                {product.price && (
                  <p style={{ color: "#25593a", fontWeight: 700 }}>
                    {product.price}
                  </p>
                )}

                <p className="candidate-card-summary">
                  {product.description || "No description yet."}
                </p>

                <div className="candidate-card-actions">
                  <button
                    type="button"
                    className="view-button"
                    onClick={() => startEdit(product)}
                  >
                    Edit
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
