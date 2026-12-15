import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import AssetForm from "../components/AssetForm";
import { useToast } from "../components/Toast";

export default function AssetNew() {
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  async function create(payload) {
    setSaving(true);
    setServerError("");
    try {
      const res = await api.post("/assets", payload);
      toast(res.message);
      navigate(`/assets/${res.data.id}`);
    } catch (e) {
      setServerError(e.message); // e.g. "Asset ID already exists"
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Add IT asset</h1>
      </div>
      <div className="panel">
        <p style={{ marginTop: 0, color: "#6b7280" }}>New assets are created with the status "Available".</p>
        <AssetForm
          saving={saving}
          serverError={serverError}
          submitLabel="Create asset"
          onSubmit={create}
          onCancel={() => navigate("/assets")}
        />
      </div>
    </div>
  );
}