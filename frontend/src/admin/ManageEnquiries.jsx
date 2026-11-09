
import { useEffect, useState } from "react";
import {
  RefreshCw,
  MessageSquare,
  Phone,
  CalendarDays,
} from "lucide-react";
import { adminRequest } from "../services/adminApi";

export default function ManageEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  async function loadEnquiries() {
    setLoading(true);
    setError("");

    try {
      const data = await adminRequest("/api/enquiries/");
      setEnquiries(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEnquiries();
  }, []);

  async function updateStatus(id, status) {
    setUpdating(id);
    setError("");

    try {
      await adminRequest(`/api/enquiries/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          enquiry_status: status,
        }),
      });

      setEnquiries((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, enquiry_status: status }
            : item
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating("");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">CUSTOMER MANAGEMENT</span>
          <h1>Customer Enquiries</h1>
          <p>View customer requests and manage their status.</p>
        </div>

        <button
          className="admin-secondary-button"
          onClick={loadEnquiries}
          disabled={loading}
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <div className="admin-loading">Loading enquiries...</div>
      ) : enquiries.length === 0 ? (
        <div className="admin-panel admin-empty">
          <MessageSquare size={34} />
          <h3>No enquiries yet</h3>
          <p>Customer enquiries will appear here after submission.</p>
        </div>
      ) : (
        <div className="admin-enquiry-list">
          {enquiries.map((item) => (
            <article className="admin-enquiry-card" key={item.id}>
              <div className="admin-enquiry-heading">
                <div>
                  <h3>{item.customer_name}</h3>
                  <span className="admin-enquiry-date">
                    <CalendarDays size={14} />
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString("en-IN")
                      : "Date unavailable"}
                  </span>
                </div>

                <span className={`admin-status ${item.enquiry_status}`}>
                  {item.enquiry_status}
                </span>
              </div>

              <div className="admin-enquiry-details">
                <p>
                  <Phone size={16} />
                  <a href={`tel:${item.phone_number}`}>
                    {item.phone_number}
                  </a>
                </p>

                <p>
                  <MessageSquare size={16} />
                  {item.number_of_travellers} traveller(s)
                </p>
              </div>

              {item.tours?.name && (
                <div className="admin-enquiry-tour">
                  <strong>Selected package:</strong> {item.tours.name}
                </div>
              )}

              {item.travel_date && (
                <div className="admin-enquiry-tour">
                  <strong>Travel date:</strong> {item.travel_date}
                </div>
              )}

              {item.message && (
                <div className="admin-enquiry-message">
                  <strong>Message</strong>
                  <p>{item.message}</p>
                </div>
              )}

              <div className="admin-enquiry-footer">
                <label>
                  Update status
                  <select
                    value={item.enquiry_status}
                    disabled={updating === item.id}
                    onChange={(e) =>
                      updateStatus(item.id, e.target.value)
                    }
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>

                {updating === item.id && (
                  <span className="admin-help-text">Updating...</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
