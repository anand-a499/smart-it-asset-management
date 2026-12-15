import { useCallback, useEffect, useState } from "react";
import { api, toQuery } from "../api";
import { EmptyState, ErrorBox, Loading, Modal, StatusBadge } from "../components/Common";
import { useToast } from "../components/Toast";
import { Link } from "react-router-dom";

const EMPTY_FORM = {
  employee_id: "",
  employee_name: "",
  email: "",
  department: "",
  employment_status: "Active",
};
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function validate(f) {
  const e = {};
  if (!f.employee_id.trim()) e.employee_id = "Employee ID is required";
  if (!f.employee_name.trim()) e.employee_name = "Name is required";
  if (!f.email.trim()) e.email = "Email is required";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address";
  if (!f.department.trim()) e.department = "Department is required";
  return e;
}

function EmployeeForm({ employee, onClose, onSaved }) {
  const isEdit = Boolean(employee);
  const [form, setForm] = useState(
    isEdit
      ? {
          employee_id: employee.employee_id,
          employee_name: employee.employee_name,
          email: employee.email,
          department: employee.department,
          employment_status: employee.employment_status,
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(ev) {
    ev.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    setServerError("");
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const res = isEdit
        ? await api.patch(`/employees/${employee.id}`, form)
        : await api.post("/employees", form);
      toast(res.message);
      onSaved();
    } catch (e) {
      setServerError(e.message); // e.g. "Email address already exists"
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit employee" : "Add employee"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {serverError && <div className="alert alert-error">{serverError}</div>}

        <label>
          Employee ID
          <input value={form.employee_id} onChange={set("employee_id")} placeholder="EMP006" />
          {errors.employee_id && <span className="field-error">{errors.employee_id}</span>}
        </label>
        <label>
          Employee name
          <input value={form.employee_name} onChange={set("employee_name")} />
          {errors.employee_name && <span className="field-error">{errors.employee_name}</span>}
        </label>
        <label>
          Email address
          <input type="email" value={form.email} onChange={set("email")} />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </label>
        <label>
          Department
          <input value={form.department} onChange={set("department")} />
          {errors.department && <span className="field-error">{errors.department}</span>}
        </label>
        <label>
          Employment status
          <select value={form.employment_status} onChange={set("employment_status")}>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </label>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Save changes" : "Create employee"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({ department: "", status: "", q: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formFor, setFormFor] = useState(undefined); // undefined = closed, null = new, object = edit

  const loadDepartments = useCallback(async () => {
    try {
      const res = await api.get("/employees/departments");
      setDepartments(res.data);
    } catch {
      /* the filter just stays empty */
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/employees${toQuery(filters)}`);
      setEmployees(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  // small delay so we don't call the API on every keystroke
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const hasFilters = filters.department || filters.status || filters.q;

  return (
    <div>
      <div className="page-head">
        <h1>Employees</h1>
        <button className="btn btn-primary" onClick={() => setFormFor(null)}>
          + Add employee
        </button>
      </div>

      <div className="filters">
        <input
          placeholder="Search name, ID or email"
          value={filters.q}
          onChange={setFilter("q")}
        />
        <select value={filters.department} onChange={setFilter("department")}>
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select value={filters.status} onChange={setFilter("status")}>
          <option value="">All statuses</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
        {hasFilters && (
          <button className="btn" onClick={() => setFilters({ department: "", status: "", q: "" })}>
            Clear
          </button>
        )}
      </div>

      {error && <ErrorBox message={error} onRetry={load} />}
      {loading && <Loading text="Loading employees..." />}

      {!loading && !error && employees.length === 0 && (
        <EmptyState
          title="No employees found"
          text={hasFilters ? "Try changing or clearing the filters." : "Add your first employee."}
        />
      )}

      {!loading && employees.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Status</th>
                <th>Assets</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td>{e.employee_id}</td>
                  <td>{e.employee_name}</td>
                  <td>{e.email}</td>
                  <td>{e.department}</td>
                  <td>
                    <StatusBadge value={e.employment_status} />
                  </td>
                  <td>
  {e.assigned_assets_count > 0 ? (
    <Link to={`/assets?employee=${e.id}`}>{e.assigned_assets_count} (view)</Link>
  ) : (
    0
  )}
</td>
                  <td>
                    <button className="btn btn-small" onClick={() => setFormFor(e)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {formFor !== undefined && (
        <EmployeeForm
          employee={formFor}
          onClose={() => setFormFor(undefined)}
          onSaved={() => {
            setFormFor(undefined);
            load();
            loadDepartments();
          }}
        />
      )}
    </div>
  );
}