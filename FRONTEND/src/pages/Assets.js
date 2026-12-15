import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, formatDate, formatINR, toQuery } from "../api";
import { EmptyState, ErrorBox, Loading, StatusBadge } from "../components/Common";
import { ASSET_CATEGORIES, ASSET_STATUSES } from "../constants";

const SORTS = [
  { value: "created_at:desc", label: "Newest first" },
  { value: "purchase_price:desc", label: "Price: high to low" },
  { value: "purchase_price:asc", label: "Price: low to high" },
  { value: "purchase_date:desc", label: "Purchase date: newest" },
  { value: "purchase_date:asc", label: "Purchase date: oldest" },
  { value: "warranty_expiry_date:asc", label: "Warranty: expiring soonest" },
];

export default function Assets() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    q: "",
    category: "",
    status: "",
    assigned_employee_id: searchParams.get("employee") || "",
    sort: "created_at:desc",
  });
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/employees").then((r) => setEmployees(r.data)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sort_by, order] = filters.sort.split(":");
      const { sort, ...rest } = filters;
      const res = await api.get(`/assets${toQuery({ ...rest, sort_by, order })}`);
      setAssets(res.data);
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
  const hasFilters = filters.q || filters.category || filters.status || filters.assigned_employee_id;
  const clear = () => setFilters({ ...filters, q: "", category: "", status: "", assigned_employee_id: "" });

  return (
    <div>
      <div className="page-head">
        <h1>IT Assets</h1>
        <Link to="/assets/new" className="btn btn-primary">+ Add asset</Link>
      </div>

      <div className="filters">
        <input placeholder="Search name, asset ID or serial no." value={filters.q} onChange={setFilter("q")} />
        <select value={filters.category} onChange={setFilter("category")}>
          <option value="">All categories</option>
          {ASSET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={filters.status} onChange={setFilter("status")}>
          <option value="">All statuses</option>
          {ASSET_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.assigned_employee_id} onChange={setFilter("assigned_employee_id")}>
          <option value="">All employees</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>{e.employee_name}</option>
          ))}
        </select>
        <select value={filters.sort} onChange={setFilter("sort")}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {hasFilters && <button className="btn" onClick={clear}>Clear</button>}
      </div>

      {error && <ErrorBox message={error} onRetry={load} />}
      {loading && <Loading text="Loading assets..." />}
      {!loading && !error && assets.length === 0 && (
        <EmptyState
          title="No assets found"
          text={hasFilters ? "Try changing or clearing the filters." : "Add your first asset."}
        />
      )}

      {!loading && assets.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Asset ID</th><th>Name</th><th>Category</th><th>Brand</th>
                <th>Purchase price</th><th>Assigned to</th><th>Warranty expiry</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <tr key={a.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/assets/${a.id}`)}>
                  <td><Link to={`/assets/${a.id}`}>{a.asset_code}</Link></td>
                  <td>{a.asset_name}</td>
                  <td>{a.asset_category}</td>
                  <td>{a.brand}</td>
                  <td>{formatINR(a.purchase_price)}</td>
                  <td>{a.assigned_employee_name || "-"}</td>
                  <td>{formatDate(a.warranty_expiry_date)}</td>
                  <td><StatusBadge value={a.asset_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}