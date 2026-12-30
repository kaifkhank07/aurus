"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Panel } from "@/components/ui/Primitives";
import { Heading } from "@/components/utils/Heading";
import { ViewReveal } from "@/components/animation";
import {
  CAREER_CTA_IMAGES,
  CAREERS_PILL_BUTTON_CLASS,
  scrollToApplyWithRole,
} from "@/data/careers/careersData";

export default function CareersCta() {
  return (
    <section className="px-4 py-8 sm:px-6 sm:py-12 lg:px-0 lg:py-16">
      <Panel
        className="bg-ink text-white rounded-[30px] sm:rounded-[48px] lg:rounded-[57px] shadow-2xl"
        innerClassName="!px-5 sm:!px-8 lg:!px-[min(4.5313vw,87px)] py-10 sm:py-14 lg:py-[min(4.9vw,95px)]"
      >
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Heading
              as="h2"
              title1="Don’t see your role?"
              title2="Write to us."
              className="uppercase max-w-[300px] sm:max-w-none"
            />

            <ViewReveal duration={800} startDelay={150}>
              <p className="mt-5 max-w-[452px] font-sans text-[15px] lg:text-[17px] leading-[1.6] tracking-[-0.015em] text-white/70 sm:mt-7">
                Send your CV and a few lines about the work you do best. We will
                keep it in mind when a suitable role opens.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    scrollToApplyWithRole({ title: "General application" })
                  }
                  className={`${CAREERS_PILL_BUTTON_CLASS} border-white bg-white text-ink hover:bg-white/85`}
                >
                  Send your CV <ArrowRight />
                </button>
                <Link
                  href="/about"
                  className={`${CAREERS_PILL_BUTTON_CLASS} border-white/40 text-white hover:bg-white hover:text-ink`}
                >
                  About Aurus
                </Link>
              </div>
            </ViewReveal>
          </div>

          <ViewReveal duration={900} startDelay={200}>
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {CAREER_CTA_IMAGES.map((img) => (
                <div
                  key={img.src}
                  className={`relative aspect-[3/5] overflow-hidden rounded-[10px] bg-white/5 ${
                    img.offset ? "lg:mt-12 lg:-mb-12" : ""
                  }`}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(min-width: 1024px) 15vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </ViewReveal>
        </div>
      </Panel>
    </section>
  );
}
