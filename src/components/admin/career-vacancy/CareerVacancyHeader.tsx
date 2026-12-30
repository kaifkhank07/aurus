"use client";

import React from "react";
import { PageHead, Btn } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";

export interface CareerVacancyHeaderProps {
  title?: string;
  sub?: string;
  totalCount?: number;
  onRefresh?: () => void;
  refreshing?: boolean;
  onAdd?: () => void;
}

export default function CareerVacancyHeader({
  title = "Career Vacancies",
  sub = "Manage open roles, compensation, requirements, and active visibility for the public Careers page.",
  totalCount,
  onRefresh,
  refreshing = false,
  onAdd,
}: CareerVacancyHeaderProps) {
  const eyebrowText =
    typeof totalCount === "number"
      ? `Career Management · ${totalCount} ${totalCount === 1 ? "Vacancy" : "Vacancies"}`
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
              title="Refresh vacancies list"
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
              <span>New Vacancy</span>
            </Btn>
          )}
        </div>
      }
    />
  );
}
