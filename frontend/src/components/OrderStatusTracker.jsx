import { Check, ChefHat, Clock, PackageCheck, Truck, XCircle } from "lucide-react";

const STATUS_BADGE = {
  pending: "badge-warning",
  confirmed: "badge-info",
  preparing: "badge-beige",
  shipped: "badge-accent",
  delivered: "badge-success",
  cancelled: "badge-error",
};

export function getStatusBadgeClass(status) {
  return STATUS_BADGE[status] || "badge-beige";
}

export default function OrderStatusTracker({ status, orderType }) {
  if (status === "cancelled") {
    return (
      <div className="alert alert-error" style={{ marginTop: 18, marginBottom: 0 }}>
        <XCircle size={18} />
        <div>
          <strong>Order Cancelled.</strong> Any reserved shopping inventory has been restored.
        </div>
      </div>
    );
  }

  const steps = [
    { key: "pending", label: "Pending", icon: Clock },
    { key: "confirmed", label: "Confirmed", icon: Check },
    {
      key: "preparing",
      label: orderType === "food" ? "Preparing" : "Processing",
      icon: orderType === "food" ? ChefHat : PackageCheck,
    },
    {
      key: "shipped",
      label: orderType === "food" ? "Out for Delivery" : "Shipped",
      icon: Truck,
    },
    { key: "delivered", label: "Delivered", icon: PackageCheck },
  ];

  const activeIdx = steps.findIndex((s) => s.key === status);

  return (
    <div className="status-stepper" role="list" aria-label="Order tracking">
      {steps.map((step, idx) => {
        const Icon = step.icon;
        const isDone = idx < activeIdx;
        const isActive = idx === activeIdx;
        return (
          <div
            key={step.key}
            role="listitem"
            className={`step-node ${isDone ? "done" : ""} ${isActive ? "active" : ""}`}
          >
            <div className="step-circle">
              <Icon size={15} />
            </div>
            <span className="step-label">{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}
