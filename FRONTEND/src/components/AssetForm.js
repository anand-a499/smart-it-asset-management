import { useState } from "react";
import { ASSET_CATEGORIES } from "../constants";

const EMPTY = {
  asset_code: "", asset_name: "", asset_category: "Laptop", brand: "", model: "",
  serial_number: "", purchase_date: "", purchase_price: "", warranty_expiry_date: "", notes: "",
};

function validate(f) {
  const e = {};
  if (!f.asset_code.trim()) e.asset_code = "Asset ID is required";
  if (!f.asset_name.trim()) e.asset_name = "Asset name is required";
  if (!f.brand.trim()) e.brand = "Brand is required";
  if (!f.model.trim()) e.model = "Model is required";
  if (!f.serial_number.trim()) e.serial_number = "Serial number is required";
  if (!f.purchase_date) e.purchase_date = "Purchase date is required";
  if (!f.warranty_expiry_date) e.warranty_expiry_date = "Warranty expiry date is required";
  if (f.purchase_price === "" || Number(f.purchase_price) <= 0)
    e.purchase_price = "Purchase price must be greater than zero";
  if (f.purchase_date && f.warranty_expiry_date && f.warranty_expiry_date < f.purchase_date)
    e.warranty_expiry_date = "Warranty expiry cannot be earlier than the purchase date";
  return e;
}

export default function AssetForm({ initial, saving, serverError, submitLabel, onSubmit, onCancel }) {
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
      asset_code: form.asset_code.trim(),
      purchase_price: Number(form.purchase_price),
    });
  }

  const field = (key, label, props = {}) => (
    <label>
      {label}
      <input value={form[key]} onChange={set(key)} {...props} />
      {errors[key] && <span className="field-error">{errors[key]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate>
      {serverError && <div className="alert alert-error">{serverError}</div>}
      <div className="form-grid">
        {field("asset_code", "Asset ID", { placeholder: "AST-011" })}
        {field("asset_name", "Asset name")}
        <label>
          Category
          <select value={form.asset_category} onChange={set("asset_category")}>
            {ASSET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {field("brand", "Brand")}
        {field("model", "Model")}
        {field("serial_number", "Serial number")}
        {field("purchase_date", "Purchase date", { type: "date" })}
        {field("purchase_price", "Purchase price (₹)", { type: "number", min: "0", step: "0.01" })}
        {field("warranty_expiry_date", "Warranty expiry date", { type: "date" })}
      </div>
      <label>
        Additional notes
        <textarea rows={3} value={form.notes} onChange={set("notes")} />
      </label>
      <div className="form-actions">
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}