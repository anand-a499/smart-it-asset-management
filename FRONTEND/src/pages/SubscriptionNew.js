import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import SubscriptionForm from "../components/SubscriptionForm";
import { useToast } from "../components/Toast";

export default function SubscriptionNew() {
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  async function create(payload) {
    setSaving(true);
    setServerError("");
    try {
      const res = await api.post("/subscriptions", payload);
      toast(res.message);
      navigate(`/subscriptions/${res.data.id}`);
    } catch (e) {
      setServerError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-head"><h1>Add subscription</h1></div>
      <div className="panel">
        <SubscriptionForm saving={saving} serverError={serverError} submitLabel="Create subscription"
          onSubmit={create} onCancel={() => navigate("/subscriptions")} />
      </div>
    </div>
  );
}