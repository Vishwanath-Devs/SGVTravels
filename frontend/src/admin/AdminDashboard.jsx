
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  MessageSquare,
  Clock,
  ArrowRight,
  Plus,
} from "lucide-react";
import { adminRequest } from "../services/adminApi";

export default function AdminDashboard() {
  const [packages, setPackages] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [packageData, enquiryData] = await Promise.all([
          adminRequest("/api/packages/"),
          adminRequest("/api/enquiries/"),
        ]);

        setPackages(packageData);
        setEnquiries(enquiryData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const newEnquiries = enquiries.filter(
    (item) => item.enquiry_status === "new"
  ).length;

  if (loading) {
    return <div className="admin-loading">Loading dashboard...</div>;
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>Manage your travel website from one place.</p>
        </div>

        <Link to="/admin/packages/new" className="admin-primary-button">
          <Plus size={18} /> Add Package
        </Link>
      </div>

      {error && <div className="admin-error">{error}</div>}

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon">
            <Package />
          </div>
          <span>Total Packages</span>
          <strong>{packages.length}</strong>
          <small>Published packages</small>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon">
            <MessageSquare />
          </div>
          <span>Total Enquiries</span>
          <strong>{enquiries.length}</strong>
          <small>Customer enquiries received</small>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon">
            <Clock />
          </div>
          <span>New Enquiries</span>
          <strong>{newEnquiries}</strong>
          <small>Waiting for a response</small>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Recent enquiries</h2>
            <p>Latest customer requests received.</p>
          </div>

          <Link to="/admin/enquiries" className="admin-text-link">
            View all <ArrowRight size={16} />
          </Link>
        </div>

        {enquiries.length === 0 ? (
          <div className="admin-empty">
            No enquiries received yet.
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Travellers</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {enquiries.slice(0, 5).map((item) => (
                  <tr key={item.id}>
                    <td>{item.customer_name}</td>
                    <td>{item.phone_number}</td>
                    <td>{item.number_of_travellers}</td>
                    <td>
                      <span className={`admin-status ${item.enquiry_status}`}>
                        {item.enquiry_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
