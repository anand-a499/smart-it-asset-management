import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { api, formatDate, formatINR } from "../api";
import { ErrorBox, Loading } from "../components/Common";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
const COLORS = ["#4f46e5", "#16a34a", "#f59e0b", "#dc2626", "#0ea5e9", "#9333ea", "#64748b", "#14b8a6"];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, x, u] = await Promise.all([
        api.get("/dashboard/summary"), api.get("/dashboard/expenses"), api.get("/dashboard/upcoming-renewals"),
      ]);
      setData({ s: s.data, x: x.data, u: u.data });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Loading text="Loading dashboard..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const { s, x, u } = data;
  const cards = [
    ["Total IT assets", s.total_assets],
    ["Assigned assets", s.assigned_assets],
    ["Available assets", s.available_assets],
    ["Assets under maintenance", s.assets_under_maintenance],
    ["Total asset purchase value", formatINR(s.total_asset_purchase_value)],
    ["Active subscriptions", s.active_subscriptions],
    ["Monthly subscription expenses", formatINR(s.monthly_subscription_expenses)],
    ["Annual subscription expenses", formatINR(s.annual_subscription_expenses)],
    ["Renewing within 30 days", s.renewals_30_days],
    ["Warranty expiring within 30 days", s.warranty_expiring_30_days],
    ["Total unused licenses", s.total_unused_licenses],
    ["Monthly unused license cost", formatINR(s.monthly_unused_license_cost)],
  ];

  const statusChart = {
    labels: x.assets_by_status.map((r) => r.status),
    datasets: [{ data: x.assets_by_status.map((r) => Number(r.count)), backgroundColor: COLORS }],
  };
  const categoryChart = {
    labels: x.by_category.map((r) => r.category),
    datasets: [{ label: "Monthly cost (₹)", data: x.by_category.map((r) => Number(r.monthly_cost)), backgroundColor: "#4f46e5" }],
  };
  const providerChart = {
    labels: x.by_provider.map((r) => r.provider),
    datasets: [{ label: "Monthly cost (₹)", data: x.by_provider.map((r) => Number(r.monthly_cost)), backgroundColor: "#16a34a" }],
  };
  const utilChart = {
    labels: x.license_utilization.map((r) => r.subscription_name),
    datasets: [{
      label: "Utilization (%)",
      data: x.license_utilization.map((r) => Number(r.utilization_pct)),
      backgroundColor: x.license_utilization.map((r) => (r.low_utilization ? "#dc2626" : "#16a34a")),
    }],
  };
  const opts = { responsive: true, plugins: { legend: { display: false } } };

  return (
    <div>
      <div className="page-head">
        <h1>Technology Dashboard</h1>
        <span style={{ color: "#6b7280" }}>As of {formatDate(s.as_of_date)} (IST)</span>
      </div>

      <div className="cards">
        {cards.map(([label, value]) => (
          <div className="card" key={label}><div className="label">{label}</div><div className="value">{value}</div></div>
        ))}
      </div>

      <div className="grid-2">
        <div className="panel"><h2>Assets by status</h2>
          <div style={{ maxWidth: 300, margin: "0 auto" }}><Doughnut data={statusChart} /></div></div>
        <div className="panel"><h2>Monthly expenses by category</h2><Bar data={categoryChart} options={opts} /></div>
        <div className="panel"><h2>Monthly expenses by provider</h2><Bar data={providerChart} options={opts} /></div>
        <div className="panel"><h2>License utilization (red = below 50%)</h2>
          <Bar data={utilChart} options={{ ...opts, scales: { y: { max: 100, beginAtZero: true } } }} /></div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h2>Upcoming renewals (30 days)</h2>
          {u.renewals.length === 0 ? <p>No renewals in the next 30 days.</p> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Subscription</th><th>Renewal</th><th>Days</th><th>Cost</th></tr></thead>
              <tbody>{u.renewals.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/subscriptions/${r.id}`}>{r.subscription_name}</Link></td>
                  <td>{formatDate(r.next_renewal_date)}</td><td>{r.days_remaining}</td>
                  <td>{formatINR(r.subscription_cost)}</td>
                </tr>))}</tbody>
            </table></div>
          )}
        </div>
        <div className="panel">
          <h2>Warranty expiring (30 days)</h2>
          {u.warranty_expiries.length === 0 ? <p>No warranties expiring in the next 30 days.</p> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Asset</th><th>Expiry</th><th>Days</th><th>Status</th></tr></thead>
              <tbody>{u.warranty_expiries.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/assets/${r.id}`}>{r.asset_code} - {r.asset_name}</Link></td>
                  <td>{formatDate(r.warranty_expiry_date)}</td><td>{r.days_remaining}</td><td>{r.asset_status}</td>
                </tr>))}</tbody>
            </table></div>
          )}
        </div>
      </div>
    </div>
  );
}