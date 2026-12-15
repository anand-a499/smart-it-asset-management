import { useState } from "react";
import { BILLING_CYCLES, SUB_CATEGORIES, SUB_STATUSES } from "../constants";

const EMPTY = {
  subscription_name: "", service_provider: "", subscription_category: "Productivity Software",
  subscription_cost: "", billing_cycle: "Monthly", subscription_start_date: "", next_renewal_date: "",
  total_licenses: "", used_licenses: "0", subscription_status: "Active", auto_renewal: "No", notes: "",
};

function validate(f) {
  const e = {};
  if (!f.subscription_name.trim()) e.subscription_name = "Name is required";
  if (!f.service_provider.trim()) e.service_provider = "Provider is required";
  if (f.subscription_cost === "" || Number(f.subscription_cost) <= 0) e.subscription_cost = "Cost must be greater than zero";
  if (!f.subscription_start_date) e.subscription_start_date = "Start date is required";
  if (!f.next_renewal_date) e.next_renewal_date = "Renewal date is required";
  if (f.subscription_start_date && f.next_renewal_date && f.next_renewal_date < f.subscription_start_date)
    e.next_renewal_date = "Renewal date cannot be earlier than the start date";
  if (f.total_licenses === "" || Number(f.total_licenses) <= 0) e.total_licenses = "Licenses must be greater than zero";
  if (f.used_licenses === "" || Number(f.used_licenses) < 0) e.used_licenses = "Used licenses cannot be negative";
  else if (Number(f.used_licenses) > Number(f.total_licenses)) e.used_licenses = "Used licenses cannot exceed total licenses";
  return e;
}

export default function SubscriptionForm({ initial, saving, serverError, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...(initial || {}) });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(ev) {
    ev.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({
      ...form,
      subscription_cost: Number(form.subscription_cost),
      total_licenses: Number(form.total_licenses),
      used_licenses: Number(form.used_licenses),
      auto_renewal: form.auto_renewal === "Yes",
    });
  }

  const field = (key, label, props = {}) => (
    <label>
      {label}
      <input value={form[key]} onChange={set(key)} {...props} />
      {errors[key] && <span className="field-error">{errors[key]}</span>}
    </label>
  );
  const select = (key, label, options) => (
    <label>
      {label}
      <select value={form[key]} onChange={set(key)}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <form onSubmit={submit} noValidate>
      {serverError && <div className="alert alert-error">{serverError}</div>}
      <div className="form-grid">
        {field("subscription_name", "Subscription name")}
        {field("service_provider", "Service provider")}
        {select("subscription_category", "Category", SUB_CATEGORIES)}
        {field("subscription_cost", "Cost (₹)", { type: "number", min: "0", step: "0.01" })}
        {select("billing_cycle", "Billing cycle", BILLING_CYCLES)}
        {field("subscription_start_date", "Start date", { type: "date" })}
        {field("next_renewal_date", "Next renewal date", { type: "date" })}
        {field("total_licenses", "Number of licenses", { type: "number", min: "1" })}
        {field("used_licenses", "Used licenses", { type: "number", min: "0" })}
        {select("subscription_status", "Status", SUB_STATUSES)}
        {select("auto_renewal", "Auto-renewal", ["Yes", "No"])}
      </div>
      <label>
        Additional notes
        <textarea rows={3} value={form.notes} onChange={set("notes")} />
      </label>
      <div className="form-actions">
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : submitLabel}</button>
      </div>
    </form>
  );
}