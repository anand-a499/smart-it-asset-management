import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import AssetDetail from "./pages/AssetDetail";
import AssetNew from "./pages/AssetNew";
import Assets from "./pages/Assets";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import SubscriptionDetail from "./pages/SubscriptionDetail";
import SubscriptionNew from "./pages/SubscriptionNew";
import Subscriptions from "./pages/Subscriptions";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/assets" element={<Assets />} />
        <Route path="/assets/new" element={<AssetNew />} />
        <Route path="/assets/:id" element={<AssetDetail />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        <Route path="/subscriptions/new" element={<SubscriptionNew />} />
        <Route path="/subscriptions/:id" element={<SubscriptionDetail />} />
        <Route path="*" element={<div><h1>Page not found</h1></div>} />
      </Route>
    </Routes>
  );
}