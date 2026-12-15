import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDate, formatINR } from "../api";
import { ErrorBox, Loading, StatusBadge } from "../components/Common";
import SubscriptionForm from "../components/SubscriptionForm";
import { useToast } from "../components/Toast";

export default function SubscriptionDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");
  const [renewing, setRenewing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSub((await api.get(`/subscriptions/${id}`)).data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function save(payload) {
    setSaving(true);
    setServerError("");
    try {
      const res = await api.patch(`/subscriptions/${id}`, payload);
      toast(res.message);
      setSub(res.data);
    } catch (e) {
      setServerError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function renew() {
    setRenewing(true);
    try {
      const res = await api.post(`/subscriptions/${id}/renew`);
      toast(res.message);
      setSub(res.data);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setRenewing(false);
    }
  }

  if (loading) return <Loading text="Loading subscription..." />;
  if (error) return (<div><ErrorBox message={error} onRetry={load} /><Link to="/subscriptions">← Back</Link></div>);

  const initial = {
    subscription_name: sub.subscription_name,
    service_provider: sub.service_provider,
    subscription_category: sub.subscription_category,
    subscription_cost: String(sub.subscription_cost),
    billing_cycle: sub.billing_cycle,
    subscription_start_date: sub.subscription_start_date,
    next_renewal_date: sub.next_renewal_date,
    total_licenses: String(sub.total_licenses),
    used_licenses: String(sub.used_licenses),
    subscription_status: sub.subscription_status,
    auto_renewal: sub.auto_renewal ? "Yes" : "No",
    notes: sub.notes || "",
  };
  const big = { fontSize: "1.15rem" };

  return (
    <div>
      <p style={{ marginTop: 0 }}><Link to="/subscriptions">← Back to subscriptions</Link></p>
      <div className="page-head">
        <h1>{sub.subscription_name}</h1>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <StatusBadge value={sub.subscription_status} />
          {sub.subscription_status === "Active" && (
            <button className="btn btn-primary" onClick={renew} disabled={renewing}>
              {renewing ? "Renewing..." : "Renew now"}
            </button>
          )}
        </div>
      </div>

      {sub.low_utilization && <div className="alert alert-warn">License utilization is below 50%. Consider reducing licenses.</div>}

      <div className="cards">
        <div className="card"><div className="label">Next renewal</div><div className="value" style={big}>{formatDate(sub.next_renewal_date)}</div></div>
        <div className="card"><div className="label">Monthly equivalent</div><div className="value" style={big}>{formatINR(sub.monthly_equivalent)}</div></div>
        <div className="card"><div className="label">Annual equivalent</div><div className="value" style={big}>{formatINR(sub.annual_equivalent)}</div></div>
        <div className="card"><div className="label">License utilization</div><div className="value" style={big}>{Number(sub.license_utilization_pct)}% ({sub.unused_licenses} unused)</div></div>
        <div className="card"><div className="label">Unused license cost / month</div><div className="value" style={big}>{formatINR(sub.unused_license_monthly_cost)}</div></div>
      </div>

      <div className="panel">
        <h2>Subscription details</h2>
        <SubscriptionForm key={sub.updated_at} initial={initial} saving={saving} serverError={serverError}
          submitLabel="Save changes" onSubmit={save} />
      </div>
    </div>
  );
}