"use client";

import React from "react";
import { PageHead, Btn } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";

export interface CareerLeadsHeaderProps {
  title?: string;
  sub?: string;
  totalCount?: number;
  onRefresh?: () => void;
  refreshing?: boolean;
  onAdd?: () => void;
}

export default function CareerLeadsHeader({
  title = "Career Leads",
  sub = "Review candidate applications, download CVs, update screening status, and record internal remarks.",
  totalCount,
  onRefresh,
  refreshing = false,
  onAdd,
}: CareerLeadsHeaderProps) {
  const eyebrowText =
    typeof totalCount === "number"
      ? `Career Management · ${totalCount} ${totalCount === 1 ? "Application" : "Applications"}`
      : "Career Management";

  return (
    <PageHead
      eyebrow={eyebrowText}
      title={title}
      sub={sub}
      actions={
        <div className="flex items-center gap-2.5 flex-wrap">
          {onRefresh && (
            <Btn
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={refreshing}
              title="Refresh career leads list"
            >
              <span
                className={`inline-block transition-transform duration-500 ${refreshing ? "rotate-180" : ""
                  }`}
              >
                <Icon name="refresh" size={13} />
              </span>
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </Btn>
          )}

          {onAdd && (
            <Btn variant="brand" size="sm" onClick={onAdd}>
              <Icon name="plus" size={14} />
              <span>New Career Lead</span>
            </Btn>
          )}
        </div>
      }
    />
  );
}
