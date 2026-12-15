import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, formatDate, formatINR, toQuery } from "../api";
import { EmptyState, ErrorBox, Loading, StatusBadge } from "../components/Common";
import { BILLING_CYCLES, SUB_CATEGORIES, SUB_STATUSES } from "../constants";

const SORTS = [
  { value: "next_renewal_date:asc", label: "Renewal: soonest" },
  { value: "subscription_cost:desc", label: "Cost: high to low" },
  { value: "subscription_cost:asc", label: "Cost: low to high" },
  { value: "subscription_name:asc", label: "Name A-Z" },
];

export default function Subscriptions() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ q: "", status: "", billing_cycle: "", category: "", sort: "next_renewal_date:asc" });
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sort_by, order] = filters.sort.split(":");
      const { sort, ...rest } = filters;
      const res = await api.get(`/subscriptions${toQuery({ ...rest, sort_by, order })}`);
      setSubs(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const hasFilters = filters.q || filters.status || filters.billing_cycle || filters.category;

  return (
    <div>
      <div className="page-head">
        <h1>Subscriptions</h1>
        <Link to="/subscriptions/new" className="btn btn-primary">+ Add subscription</Link>
      </div>

      <div className="filters">
        <input placeholder="Search name or provider" value={filters.q} onChange={setFilter("q")} />
        <select value={filters.status} onChange={setFilter("status")}>
          <option value="">All statuses</option>
          {SUB_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.billing_cycle} onChange={setFilter("billing_cycle")}>
          <option value="">All billing cycles</option>
          {BILLING_CYCLES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.category} onChange={setFilter("category")}>
          <option value="">All categories</option>
          {SUB_CATEGORIES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.sort} onChange={setFilter("sort")}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {hasFilters && (
          <button className="btn" onClick={() => setFilters({ ...filters, q: "", status: "", billing_cycle: "", category: "" })}>Clear</button>
        )}
      </div>

      {error && <ErrorBox message={error} onRetry={load} />}
      {loading && <Loading text="Loading subscriptions..." />}
      {!loading && !error && subs.length === 0 && (
        <EmptyState title="No subscriptions found" text={hasFilters ? "Try changing or clearing the filters." : "Add your first subscription."} />
      )}

      {!loading && subs.length > 0 && (
        <>
          <p style={{ color: "#6b7280", fontSize: "0.85rem" }}>Orange rows: active subscriptions with license utilization below 50%.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th><th>Provider</th><th>Category</th><th>Cost</th><th>Billing</th>
                  <th>Next renewal</th><th>License utilization</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id} className={s.low_utilization ? "row-warn" : ""} style={{ cursor: "pointer" }}
                      onClick={() => navigate(`/subscriptions/${s.id}`)}>
                    <td><Link to={`/subscriptions/${s.id}`}>{s.subscription_name}</Link></td>
                    <td>{s.service_provider}</td>
                    <td>{s.subscription_category}</td>
                    <td>{formatINR(s.subscription_cost)}</td>
                    <td>{s.billing_cycle}</td>
                    <td>{formatDate(s.next_renewal_date)}</td>
                    <td>
                      {s.used_licenses}/{s.total_licenses} ({Number(s.license_utilization_pct)}%)
                      {s.low_utilization && <strong style={{ color: "#c2410c" }}> Low</strong>}
                    </td>
                    <td><StatusBadge value={s.subscription_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}