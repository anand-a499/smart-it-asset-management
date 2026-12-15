import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDate, formatINR } from "../api";
import AssetForm from "../components/AssetForm";
import { ErrorBox, Loading, Modal, StatusBadge } from "../components/Common";
import { useToast } from "../components/Toast";

export default function AssetDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [asset, setAsset] = useState(null);
  const [employees, setEmployees] = useState([]); // active employees only
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [empId, setEmpId] = useState("");
  const [confirmUnassign, setConfirmUnassign] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [a, e] = await Promise.all([api.get(`/assets/${id}`), api.get("/employees?status=Active")]);
      setAsset(a.data);
      setNewStatus(a.data.asset_status);
      setEmployees(e.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  function applyResult(res) {
    toast(res.message);
    setAsset(res.data);
    setNewStatus(res.data.asset_status);
    setEmpId("");
  }

  async function saveDetails(payload) {
    setSaving(true);
    setServerError("");
    try {
      applyResult(await api.patch(`/assets/${id}`, payload));
    } catch (e) {
      setServerError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function runAction(fn) {
    setBusy(true);
    try {
      applyResult(await fn());
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
      setConfirmUnassign(false);
    }
  }

  if (loading) return <Loading text="Loading asset..." />;
  if (error)
    return (
      <div>
        <ErrorBox message={error} onRetry={load} />
        <Link to="/assets">← Back to assets</Link>
      </div>
    );

  const isAssigned = asset.asset_status === "Assigned";
  const canAssign = asset.asset_status === "Available";
  // "Assigned" is only set through the Assign action, so it's offered only when already assigned
  const statusOptions = isAssigned
    ? ["Assigned", "Available", "Under Maintenance", "Retired"]
    : ["Available", "Under Maintenance", "Retired"];

  const initial = {
    asset_code: asset.asset_code,
    asset_name: asset.asset_name,
    asset_category: asset.asset_category,
    brand: asset.brand,
    model: asset.model,
    serial_number: asset.serial_number,
    purchase_date: asset.purchase_date,
    purchase_price: String(asset.purchase_price),
    warranty_expiry_date: asset.warranty_expiry_date,
    notes: asset.notes || "",
  };

  return (
    <div>
      <p style={{ marginTop: 0 }}><Link to="/assets">← Back to assets</Link></p>
      <div className="page-head">
        <h1>{asset.asset_name}</h1>
        <StatusBadge value={asset.asset_status} />
      </div>

      <div className="cards">
        <div className="card"><div className="label">Asset ID</div><div className="value" style={{ fontSize: "1.1rem" }}>{asset.asset_code}</div></div>
        <div className="card"><div className="label">Purchase price</div><div className="value" style={{ fontSize: "1.1rem" }}>{formatINR(asset.purchase_price)}</div></div>
        <div className="card"><div className="label">Warranty expiry</div><div className="value" style={{ fontSize: "1.1rem" }}>{formatDate(asset.warranty_expiry_date)}</div></div>
        <div className="card"><div className="label">Assigned to</div><div className="value" style={{ fontSize: "1.1rem" }}>{asset.assigned_employee_name || "-"}</div></div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h2>Asset details</h2>
          <AssetForm
            key={asset.updated_at}
            initial={initial}
            saving={saving}
            serverError={serverError}
            submitLabel="Save changes"
            onSubmit={saveDetails}
          />
        </div>

        <div>
          <div className="panel">
            <h2>Assignment</h2>
            {isAssigned && (
              <>
                <p>
                  Currently assigned to <strong>{asset.assigned_employee_name}</strong> ({asset.assigned_employee_code}).
                </p>
                <button className="btn btn-danger" disabled={busy} onClick={() => setConfirmUnassign(true)}>
                  Unassign
                </button>
              </>
            )}
            {canAssign && (
              <>
                <label>
                  Assign to an active employee
                  <select value={empId} onChange={(e) => setEmpId(e.target.value)}>
                    <option value="">Select employee...</option>
                    {employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.employee_name} ({e.employee_id}) - {e.department}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="btn btn-primary"
                  disabled={!empId || busy}
                  onClick={() => runAction(() => api.post(`/assets/${id}/assign`, { employee_id: Number(empId) }))}
                >
                  {busy ? "Assigning..." : "Assign"}
                </button>
              </>
            )}
            {!isAssigned && !canAssign && (
              <div className="alert alert-warn">
                Assets that are "{asset.asset_status}" cannot be assigned. Change the status to Available first.
              </div>
            )}
          </div>

          <div className="panel">
            <h2>Change status</h2>
            <label>
              Status
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                {statusOptions.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            {isAssigned && newStatus !== "Assigned" && (
              <div className="alert alert-warn">This will also unassign the asset from {asset.assigned_employee_name}.</div>
            )}
            <button
              className="btn btn-primary"
              disabled={busy || newStatus === asset.asset_status}
              onClick={() => runAction(() => api.patch(`/assets/${id}`, { asset_status: newStatus }))}
            >
              Update status
            </button>
          </div>
        </div>
      </div>

      {confirmUnassign && (
        <Modal title="Unassign asset?" onClose={() => setConfirmUnassign(false)}>
          <p>
            Remove <strong>{asset.asset_name}</strong> from {asset.assigned_employee_name}? Its status will change to Available.
          </p>
          <div className="form-actions">
            <button className="btn" onClick={() => setConfirmUnassign(false)}>Cancel</button>
            <button className="btn btn-danger" disabled={busy} onClick={() => runAction(() => api.post(`/assets/${id}/unassign`))}>
              Yes, unassign
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}