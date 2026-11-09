
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  MapPin,
  RefreshCw,
  Package,
} from "lucide-react";

import { adminRequest } from "../services/adminApi";

export default function ManagePackages() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPackages() {
    setLoading(true);
    setError("");

    try {
      const data = await adminRequest("/api/packages/");
      setPackages(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load packages.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPackages();
  }, []);

  async function deletePackage(id, name) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${name}"?`
    );

    if (!confirmed) return;

    try {
      await adminRequest(`/api/packages/${id}`, {
        method: "DELETE",
      });

      setPackages((previous) =>
        previous.filter((item) => item.id !== id)
      );
    } catch (err) {
      setError(err.message || "Unable to delete package.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">TOUR MANAGEMENT</span>
          <h1>Manage Packages</h1>
          <p>Add, update and manage your travel packages.</p>
        </div>

        <Link
          to="/admin/packages/new"
          className="admin-primary-button"
        >
          <Plus size={18} />
          Add New Package
        </Link>
      </div>

      <div className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>All packages</h2>
            <p>{packages.length} packages</p>
          </div>

          <button
            className="admin-icon-button"
            onClick={loadPackages}
            title="Refresh"
            type="button"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {error && <div className="admin-error">{error}</div>}

        {loading ? (
          <div className="admin-empty">Loading packages...</div>
        ) : packages.length === 0 ? (
          <div className="admin-empty">
            <PackageEmpty />
            <p>No packages added yet.</p>

            <Link
              to="/admin/packages/new"
              className="admin-text-link"
            >
              Add your first package
            </Link>
          </div>
        ) : (
          <div className="admin-package-list">
            {packages.map((item) => (
              <article
                className="admin-package-row"
                key={item.id}
              >
                <img
                  src={item.photo_url || "/images/placeholder.jpg"}
                  alt={item.name}
                  className="admin-package-image"
                />

                <div className="admin-package-info">
                  <h3>{item.name}</h3>

                  <p>
                    <MapPin size={14} />
                    {item.destination}
                  </p>

                  <div className="admin-package-meta">
                    <span>
                      ₹{Number(item.price).toLocaleString("en-IN")}
                    </span>

                    <span className={`admin-status ${item.status}`}>
                      {item.status?.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <div className="admin-row-actions">
                  <Link
                    to={`/admin/packages/${item.id}/edit`}
                    className="admin-icon-button"
                    title="Edit package"
                  >
                    <Pencil size={17} />
                  </Link>

                  <button
                    className="admin-icon-button danger"
                    title="Delete package"
                    type="button"
                    onClick={() =>
                      deletePackage(item.id, item.name)
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PackageEmpty() {
  return (
    <div className="admin-empty-icon">
      <Package size={30} />
    </div>
  );
}
