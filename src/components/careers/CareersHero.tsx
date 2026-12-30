"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Container } from "@/components/ui/Primitives";
import { Heading } from "@/components/utils/Heading";
import { ViewReveal } from "@/components/animation";
import { useScrollNavigation } from "@/components/utils/Scroll";
import { useCareerStore } from "@/store/useCareerStore";
import { CAREERS_PILL_BUTTON_CLASS } from "@/data/careers/careersData";
import { useAssets } from "@/data";

const leadCopyClass =
  "font-sans text-[15px] sm:text-[17px] lg:text-[19px] leading-[1.45] tracking-[-0.025em] text-muted";

export default function CareersHero() {
  const { handleScroll } = useScrollNavigation();
  const { publicVacancies, isLoadingPublicVacancies } = useCareerStore();

  const assets = useAssets();

  const openCount = publicVacancies.length;
  const hiringText = isLoadingPublicVacancies
    ? "Loading open roles…"
    : openCount > 0
      ? `${openCount} open ${openCount === 1 ? "role" : "roles"} across ${Array.from(new Set(publicVacancies.map((v) => v.location))).join(", ")
      }`
      : "Accepting general applications";

  const highlights = [
    {
      label: "Cities",
      value: "Mumbai, Noida, Ahmedabad, Pune and Jalandhar",
    },
    {
      label: "Teams",
      value: "Operations, People, Finance and Projects",
    },
    {
      label: "Hiring now",
      value: hiringText,
    },
    {
      label: "Company",
      value: "A Colstay Limited brand",
    },
  ];

  return (
    <section className="py-8 pt-4 sm:py-12 sm:pt-8 lg:py-16 lg:pt-10">
      <Container className="space-y-4 sm:space-y-8 lg:space-y-12">
        <div>
          <Heading
            as="h1"
            title1="Write your next chapter"
            title2="With us."
            className="uppercase sm:max-w-2xl xl:max-w-4xl"
          />

          <p className={`${leadCopyClass} mt-4 sm:mt-5 lg:mt-6 max-w-[46ch]`}>
            Aurus runs luxury student residences in Mumbai, Noida, Ahmedabad,
            Pune and Jalandhar. We are looking for people who take pride in
            running them well.
          </p>
        </div>

        <ViewReveal duration={700} startDelay={100}>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="#open-roles"
              onClick={(e) => handleScroll(e, "#open-roles")}
              className={`${CAREERS_PILL_BUTTON_CLASS} border-ink bg-ink text-paper hover:bg-neutral-800`}
            >
              See open roles <ArrowRight />
            </Link>
            <Link
              href="#apply"
              onClick={(e) => handleScroll(e, "#apply")}
              className={`${CAREERS_PILL_BUTTON_CLASS} border-ink text-ink hover:bg-ink hover:text-paper`}
            >
              Send your CV <ArrowRight />
            </Link>
          </div>
        </ViewReveal>

        <ViewReveal duration={900} startDelay={200}>
          <div className="grid w-full grid-cols-1 gap-6 rounded-[20px] border border-ink/[0.08] bg-white p-6 sm:p-8 lg:grid-cols-2 lg:gap-0 lg:p-10">
            <div className="flex flex-col space-y-4 sm:space-y-6 lg:pr-10 lg:pt-4">
              <Heading
                as="h2"
                title1="The people behind"
                title2="The ease."
                className="uppercase"
                title1ClassName="text-[38px] sm:text-[42px] md:text-6xl lg:text-5xl xl:text-[56px] leading-[0.9]"
                title2ClassName="text-[38px] sm:text-[42px] md:text-6xl lg:text-5xl xl:text-[56px] leading-[0.9]"
              />

              <p className={leadCopyClass}>
                A resident notices that the room is clean, dinner is good and
                help comes quickly. Someone on our team made each of those
                happen.
              </p>
              <p className={leadCopyClass}>
                Whether you keep the accounts, lead a residence or build the
                next one, your work ends up in a student’s everyday life.
              </p>
              <p className={leadCopyClass}>
                For many of them, Aurus is the first home they choose for
                themselves. We want people who look after it as if it were their
                own.
              </p>

              <dl className="border-t border-ink/15 lg:!mt-auto">
                {highlights.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col gap-1 border-b border-ink/15 py-3 sm:flex-row sm:items-baseline sm:gap-6 lg:py-3.5"
                  >
                    <dt className="font-mono uppercase text-[11px] lg:text-[12px] tracking-[2px] text-muted sm:w-[130px] sm:shrink-0">
                      {item.label}
                    </dt>
                    <dd className="font-sans text-[15px] lg:text-[17px] leading-[1.4] tracking-[-0.02em] text-ink">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[10px] bg-ink/5 lg:aspect-auto lg:min-h-[600px]">
              <Image
                src={assets.careerillustarte}
                alt="Living area at an Aurus residence with a curved cream sofa, marble coffee table and timber panelling"
                fill
                priority
                sizes="(min-width: 1024px) 46vw, 100vw"
                className="object-cover transition-transform duration-1000 ease-out hover:scale-[1.015]"
              />
            </div>
          </div>
        </ViewReveal>
      </Container>
    </section>
  );
}
