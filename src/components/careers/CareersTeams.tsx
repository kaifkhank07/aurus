"use client";

import { Container, Eyebrow } from "@/components/ui/Primitives";
import { Heading } from "@/components/utils/Heading";
import { ViewReveal } from "@/components/animation";
import { CAREER_TEAMS } from "@/data/careers/careersData";

export default function CareersTeams() {
  return (
    <section className="py-8 sm:py-12 lg:py-16">
      <Container className="space-y-4 sm:space-y-8 lg:space-y-12">
        <Eyebrow>Teams</Eyebrow>

        <Heading
          as="h2"
          title1="Four teams, one"
          title2="Residence."
          className="uppercase"
        />

        <ViewReveal duration={800} startDelay={150}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {CAREER_TEAMS.map((team) => (
              <div
                key={team.name}
                className="flex flex-col gap-3 rounded-[10px] border border-t-2 border-ink/10 border-t-[#C5A059] bg-[#FAF8F5] p-4 sm:p-5 transition-all duration-300 hover:shadow-md hover:border-ink/20"
              >
                <h3 className="font-sans uppercase text-[18px] tracking-[-0.02em] text-ink">
                  {team.name}
                </h3>
                <p className="font-sans text-[14px] lg:text-[15px] leading-[1.45] tracking-[-0.01em] text-muted">
                  {team.description}
                </p>
              </div>
            ))}
          </div>
        </ViewReveal>
      </Container>
    </section>
  );
}
