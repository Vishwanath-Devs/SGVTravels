import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Upload, Image } from "lucide-react";
import { adminRequest } from "../services/adminApi";

const initialForm = {
  name: "",
  destination: "",
  price: "",
  description: "",
  contact_number: "",
  travel_date: "",
  duration: "",
  status: "upcoming",
};

export default function PackageForm() {
  const { packageId } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(packageId);

  const [form, setForm] = useState(initialForm);
  const [photo, setPhoto] = useState(null);
  const [existingPhoto, setExistingPhoto] = useState("");
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;

    async function loadPackage() {
      try {
        const data = await adminRequest(`/api/packages/${packageId}`);

        setForm({
          name: data.name || "",
          destination: data.destination || "",
          price: data.price ?? "",
          description: data.description || "",
          contact_number: data.contact_number || "",
          travel_date: data.travel_date || "",
          duration: data.duration || "",
          status:
            data.status === "next_trip"
              ? "upcoming"
              : data.status || "upcoming",
        });

        setExistingPhoto(data.photo_url || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadPackage();
  }, [editing, packageId]);

  function updateField(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  function selectPhoto(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/jpg"].includes(file.type)) {
      setError("Please select a JPG/JPEG image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      e.target.value = "";
      return;
    }

    setError("");
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (editing) {
        const updateData = {
          ...form,
          price: Number(form.price),
          travel_date: form.travel_date || null,
          duration: form.duration || null,
        };

        await adminRequest(`/api/packages/${packageId}`, {
          method: "PATCH",
          body: JSON.stringify(updateData),
        });
      } else {
        if (!photo) {
          throw new Error("Please select a package JPG image.");
        }

        const data = new FormData();

        Object.entries(form).forEach(([key, value]) => {
          if (value !== "" && value !== null) {
            data.append(key, value);
          }
        });

        data.append("photo", photo);

        await adminRequest("/api/packages/", {
          method: "POST",
          body: data,
        });
      }

      navigate("/admin/packages");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="admin-loading">Loading package...</div>;
  }

  return (
    <div className="admin-page">
      <Link to="/admin/packages" className="admin-back-link">
        <ArrowLeft size={17} /> Back to packages
      </Link>

      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">TOUR MANAGEMENT</span>
          <h1>{editing ? "Edit Package" : "Add New Package"}</h1>
          <p>
            {editing
              ? "Update the selected travel package."
              : "Enter the details of your new travel package."}
          </p>
        </div>
      </div>

      <form className="admin-form-panel" onSubmit={handleSubmit}>
        {error && <div className="admin-error">{error}</div>}

        <div className="admin-form-grid">
          <label>
            Package name *
            <input
              name="name"
              value={form.name}
              onChange={updateField}
              placeholder="Example: Spiritual Karnataka"
              minLength={2}
              maxLength={150}
              required
            />
          </label>

          <label>
            Destination *
            <input
              name="destination"
              value={form.destination}
              onChange={updateField}
              placeholder="Example: Karnataka, India"
              minLength={2}
              maxLength={150}
              required
            />
          </label>

          <label>
            Package price (₹) *
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={updateField}
              required
            />
          </label>

          <label>
            Contact number *
            <input
              name="contact_number"
              type="tel"
              value={form.contact_number}
              onChange={updateField}
              minLength={7}
              maxLength={20}
              placeholder="Agency contact number"
              required
            />
          </label>

          <label>
            Travel date
            <input
              name="travel_date"
              type="date"
              value={form.travel_date}
              onChange={updateField}
            />
          </label>

          <label>
            Duration
            <input
              name="duration"
              value={form.duration}
              onChange={updateField}
              placeholder="Example: 4 Days / 3 Nights"
            />
          </label>

          <label>
            Package status *
            <select
              name="status"
              value={form.status}
              onChange={updateField}
              required
            >
              <option value="upcoming">Upcoming – Available for enquiry</option>
              <option value="ongoing">Ongoing – Trip in progress</option>
              <option value="completed">Completed – Trip finished</option>
            </select>
          </label>

          <label className="admin-full-width">
            Package description *
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              rows="5"
              minLength={5}
              placeholder="Describe this travel package..."
              required
            />
          </label>

          <div className="admin-full-width">
            <label className="admin-upload-label">
              Package photograph {!editing && "*"}
              <div className="admin-upload-box">
                {preview || existingPhoto ? (
                  <img
                    src={preview || existingPhoto}
                    alt="Package preview"
                  />
                ) : (
                  <div className="admin-upload-placeholder">
                    <Image size={32} />
                    <strong>Upload package photograph</strong>
                    <span>JPG/JPEG only · Maximum 5 MB</span>
                  </div>
                )}

                <span className="admin-upload-action">
                  <Upload size={16} />
                  {editing ? "Choose replacement" : "Choose image"}
                </span>

                <input
                  type="file"
                  accept=".jpg,.jpeg,image/jpeg"
                  onChange={selectPhoto}
                  required={!editing}
                />
              </div>
            </label>

            {editing && (
              <p className="admin-help-text">
                The existing image will be kept. The current backend
                supports package detail editing but not image replacement.
              </p>
            )}
          </div>
        </div>

        <div className="admin-form-actions">
          <Link to="/admin/packages" className="admin-secondary-button">
            Cancel
          </Link>

          <button
            type="submit"
            className="admin-primary-button"
            disabled={saving}
          >
            <Save size={17} />
            {saving
              ? "Saving..."
              : editing
                ? "Save Changes"
                : "Create Package"}
          </button>
        </div>
      </form>
    </div>
  );
}
