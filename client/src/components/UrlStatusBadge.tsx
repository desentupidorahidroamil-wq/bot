import { CheckCircle2, XCircle, Clock } from "lucide-react";

interface UrlStatusBadgeProps {
  status: "online" | "offline" | "pending" | "error";
  statusCode?: number;
}

export function UrlStatusBadge({ status, statusCode }: UrlStatusBadgeProps) {
  const statusConfig = {
    online: {
      label: "Online",
      icon: CheckCircle2,
      bgColor: "bg-[oklch(0.6_0.2_142)]",
      textColor: "text-white",
      dotColor: "bg-[oklch(0.6_0.2_142)]",
    },
    offline: {
      label: "Offline",
      icon: XCircle,
      bgColor: "bg-[oklch(0.6_0.2_25)]",
      textColor: "text-white",
      dotColor: "bg-[oklch(0.6_0.2_25)]",
    },
    pending: {
      label: "Verificando...",
      icon: Clock,
      bgColor: "bg-[oklch(0.7_0.15_85)]",
      textColor: "text-white",
      dotColor: "bg-[oklch(0.7_0.15_85)]",
    },
    error: {
      label: "Erro",
      icon: XCircle,
      bgColor: "bg-[oklch(0.6_0.2_25)]",
      textColor: "text-white",
      dotColor: "bg-[oklch(0.6_0.2_25)]",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <Icon className={`w-5 h-5 ${status === "pending" ? "animate-spin" : ""}`} />
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-semibold">{config.label}</span>
        {statusCode && (
          <span className="text-xs text-muted-foreground">HTTP {statusCode}</span>
        )}
      </div>
    </div>
  );
}

export function UrlStatusDot({ status }: { status: "online" | "offline" | "pending" | "error" }) {
  const statusConfig = {
    online: "bg-[oklch(0.6_0.2_142)]",
    offline: "bg-[oklch(0.6_0.2_25)]",
    pending: "bg-[oklch(0.7_0.15_85)]",
    error: "bg-[oklch(0.6_0.2_25)]",
  };

  return (
    <div
      className={`w-3 h-3 rounded-full ${statusConfig[status]} ${
        status === "pending" || status === "error" ? "animate-pulse" : ""
      }`}
    />
  );
}
