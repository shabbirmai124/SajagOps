"use client";

import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Clock3, ShieldAlert, Wrench, X } from "lucide-react";

export function IconButton({
  label,
  children,
  onClick,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button type="button" aria-label={label} title={label} className={`icon-button ${className}`} onClick={onClick}>
      {children}
    </button>
  );
}

export function StatusPill({ status }: { status: string }) {
  const isRed =
    status === "Overdue" ||
    status === "Rejected" ||
    status === "High" ||
    status === "Issue Found" ||
    status === "Fail" ||
    status === "Urgent";

  const isAmber =
    status === "Due soon" ||
    status === "Needs review" ||
    status === "Review due" ||
    status === "Medium" ||
    status === "Attention required" ||
    status === "Under Maintenance" ||
    status === "Awaiting verification" ||
    status === "Draft (Offline)" ||
    status === "Needs Professional Review" ||
    status === "Reminder" ||
    status === "Invited";

  const isBlue =
    status === "Upcoming" ||
    status === "Open" ||
    status === "Assigned" ||
    status === "Work scheduled" ||
    status === "Low" ||
    status === "Scheduled" ||
    status === "Pending" ||
    status === "Retired" ||
    status === "Info";

  const cls = isRed ? "status-red" : isAmber ? "status-amber" : isBlue ? "status-blue" : "status-green";

  return (
    <span className={`status-tag ${cls}`}>
      {isRed ? (
        <ShieldAlert size={12} aria-hidden="true" />
      ) : isAmber ? (
        <AlertCircle size={12} aria-hidden="true" />
      ) : isBlue ? (
        status === "Work scheduled" || status === "Assigned" ? (
          <Wrench size={12} aria-hidden="true" />
        ) : (
          <Clock3 size={12} aria-hidden="true" />
        )
      ) : (
        <CheckCircle2 size={12} aria-hidden="true" />
      )}
      <span>{status}</span>
    </span>
  );
}

export function Avatar({ initials, color }: { initials: string; color: string }) {
  return <span className={`avatar avatar-${color}`}>{initials}</span>;
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  width = 480,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className={`enterprise-modal ${width >= 520 ? "modal-lg" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
}

export function Drawer({
  kicker,
  title,
  subtitle,
  onClose,
  children,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="detail-drawer" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <div className="panel-kicker">{kicker}</div>
            <h2>{title}</h2>
            {subtitle && <p className="drawer-subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="icon-button" aria-label="Close panel" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

export function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
