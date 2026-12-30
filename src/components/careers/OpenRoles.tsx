"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Container, Eyebrow } from "@/components/ui/Primitives";
import { Heading } from "@/components/utils/Heading";
import { ViewReveal } from "@/components/animation";
import { useCareerStore } from "@/store/useCareerStore";
import {
  CAREER_PREFERENCE_LABELS,
  formatCareerSalary,
} from "@/types/career-vacancy.types";
import {
  CAREERS_PILL_BUTTON_CLASS,
  scrollToApplyWithRole,
} from "@/data/careers/careersData";

export default function OpenRoles() {
  const [openRoleIndex, setOpenRoleIndex] = useState<number | null>(0);
  const {
    publicVacancies,
    isLoadingPublicVacancies,
    publicVacanciesError,
    fetchPublicVacancies,
  } = useCareerStore();

  useEffect(() => {
    fetchPublicVacancies();
  }, [fetchPublicVacancies]);

  return (
    <section id="open-roles" className="scroll-mt-6 py-8 sm:py-12 lg:py-16">
      <Container className="space-y-4 sm:space-y-8 lg:space-y-12">
        <Eyebrow
          right={
            <span className="font-mono uppercase text-[clamp(12px,0.7292vw,14px)] leading-[1.7857] tracking-[2px] text-muted">
              {isLoadingPublicVacancies
                ? "Loading…"
                : `${publicVacancies.length} open`}
            </span>
          }
        >
          Open roles
        </Eyebrow>

        <Heading
          as="h2"
          title1="Find your place at"
          title2="Aurus."
          className="uppercase"
        />

        <ViewReveal duration={800} startDelay={150}>
          {isLoadingPublicVacancies && publicVacancies.length === 0 ? (
            <div className="border-t border-b border-ink/15 py-12 text-center font-sans text-[15px] text-muted">
              Loading open roles…
            </div>
          ) : publicVacanciesError ? (
            <div className="border-t border-b border-ink/15 py-10 text-center space-y-4">
              <p className="font-sans text-[15px] text-[#B3261E]">
                {publicVacanciesError}
              </p>
              <button
                type="button"
                onClick={() => fetchPublicVacancies()}
                className={`${CAREERS_PILL_BUTTON_CLASS} border-ink text-ink hover:bg-ink hover:text-paper`}
              >
                Try again
              </button>
            </div>
          ) : publicVacancies.length === 0 ? (
            <div className="border-t border-b border-ink/15 py-12 text-center space-y-4">
              <p className="font-sans text-[15px] sm:text-[17px] text-muted">
                There are no open roles listed right now, but we always welcome
                general applications.
              </p>
              <button
                type="button"
                onClick={() =>
                  scrollToApplyWithRole({ title: "General application" })
                }
                className={`${CAREERS_PILL_BUTTON_CLASS} border-ink bg-ink text-paper hover:bg-neutral-800`}
              >
                Send your CV <ArrowRight />
              </button>
            </div>
          ) : (
            <div className="border-t border-ink/15">
              {publicVacancies.map((role, index) => {
                const isOpen = openRoleIndex === index;
                const numLabel = String(index + 1).padStart(2, "0");

                return (
                  <div key={role.id} className="border-b border-ink/15">
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`role-${index}`}
                        onClick={() =>
                          setOpenRoleIndex(isOpen ? null : index)
                        }
                        className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-5 text-left transition-colors hover:bg-black/[0.02] sm:py-6 lg:grid-cols-[48px_1.1fr_1fr_1fr_auto] lg:gap-x-6"
                      >
                        <span className="hidden font-mono text-[12px] tracking-[1.5px] text-muted lg:block">
                          {numLabel}
                        </span>
                        <span className="font-sans uppercase text-[20px] sm:text-[24px] lg:text-[28px] font-light leading-[1.1] tracking-[-0.02em] text-ink">
                          {role.title}
                        </span>
                        <span className="col-start-1 row-start-2 font-sans text-[14px] lg:text-[16px] text-muted lg:col-start-3 lg:row-start-1">
                          {formatCareerSalary(role.salary)}
                        </span>
                        <span className="col-start-1 row-start-3 font-sans text-[14px] lg:text-[16px] text-muted lg:col-start-4 lg:row-start-1">
                          {role.location} · {role.experience}
                        </span>
                        <span
                          aria-hidden="true"
                          className="relative col-start-2 row-start-1 flex h-9 w-9 items-center justify-center rounded-full border border-ink/25 lg:col-start-5"
                        >
                          <span className="absolute h-px w-3 bg-ink" />
                          <span
                            className={`absolute h-3 w-px bg-ink transition-transform duration-300 ${isOpen ? "scale-y-0" : ""
                              }`}
                          />
                        </span>
                      </button>
                    </h3>

                    <div
                      id={`role-${index}`}
                      hidden={!isOpen}
                      className="pb-8 lg:pb-12 lg:pl-[72px]"
                    >
                      <p className="font-display italic text-[24px] sm:text-[28px] lg:text-[34px] leading-[1.15] tracking-[-0.02em] text-ink">
                        {role.summary}
                      </p>
                      <p className="mt-3 font-sans text-[14px] lg:text-[16px] text-muted">
                        {[
                          role.team,
                          role.type,
                          CAREER_PREFERENCE_LABELS[role.preference] ||
                            role.preference,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>

                      <div className="mt-7 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
                        <div>
                          <h4 className="font-mono uppercase text-[11px] lg:text-[13px] tracking-[2px] text-ink">
                            What you will do
                          </h4>
                          <ul className="mt-3 border-t border-ink/15">
                            {role.remit.map((item) => (
                              <li
                                key={item}
                                className="border-b border-ink/15 py-3 font-sans text-[14px] sm:text-[15px] lg:text-[16px] leading-[1.45] tracking-[-0.015em] text-muted"
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h4 className="font-mono uppercase text-[11px] lg:text-[13px] tracking-[2px] text-ink">
                            What we look for
                          </h4>
                          <ul className="mt-3 border-t border-ink/15">
                            {role.lookFor.map((item) => (
                              <li
                                key={item}
                                className="border-b border-ink/15 py-3 font-sans text-[14px] sm:text-[15px] lg:text-[16px] leading-[1.45] tracking-[-0.015em] text-muted"
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          scrollToApplyWithRole({
                            id: role.id,
                            title: role.title,
                          })
                        }
                        className={`${CAREERS_PILL_BUTTON_CLASS} mt-8 w-full border-ink bg-ink text-paper hover:bg-neutral-800 sm:w-auto`}
                      >
                        Apply for this role <ArrowRight />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ViewReveal>
      </Container>
    </section>
  );
}
