"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Container } from "@/components/ui/Primitives";
import { Heading } from "@/components/utils/Heading";
import { ViewReveal } from "@/components/animation";
import { aboutHeroData } from "@/data/about/hero";
import { aboutStoryData } from "@/data/about/story";

export function AboutHero() {
  return (
    <section className="py-8 pt-4 sm:py-12 sm:pt-8 lg:py-16 lg:pt-10">
      <Container className="space-y-4 sm:space-y-8">
        {/* Top Hero Header: Title & Mission Subtitle */}
        <Heading
          as="h1"
          title1={aboutHeroData.titleTop}
          title2={aboutHeroData.titleAccent}
          className="uppercase max-w-[18ch] sm:max-w-3xl lg:max-w-4xl"
        />

        <p className="max-w-[44ch] font-sans font-regular text-[15px] sm:text-[17px] lg:text-[19px] leading-[1.45] tracking-[-0.025em] text-muted">
          {aboutHeroData.body}
        </p>

        {/* Mobile / Tablet Enquire CTA Button (matching mobile UI reference) */}
        <ViewReveal duration={800} className="block lg:hidden w-full">
          <Link
            href={aboutHeroData.cta.href}
            className="w-full h-[46px] sm:h-[50px] rounded-full bg-ink text-paper font-mono text-[11px] sm:text-[12px] tracking-[2px] uppercase flex items-center justify-center gap-2 transition-all duration-300 hover:bg-neutral-800 active:scale-[0.99] shadow-sm"
          >
            <span>{aboutHeroData.cta.label}</span>
            <ArrowRight />
          </Link>
        </ViewReveal>

        {/* The Aurus Story Card */}
        <ViewReveal duration={800} startDelay={80} className="mt-6 sm:mt-10 lg:mt-14">
          <div className="grid w-full grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-0 rounded-[20px] border border-ink/[0.08] bg-white p-6 sm:p-8 lg:p-10">
            {/* Left Column: Heading & Paragraphs */}
            <div className="flex flex-col lg:pt-8 space-y-4 sm:space-y-6">
              <Heading
                title1={aboutStoryData.titleTop}
                title2={aboutStoryData.titleAccent}
                className="uppercase max-w-[200px] sm:max-w-full"
                title1ClassName="text-[38px] sm:text-[42px] md:text-6xl lg:text-7xl xl:text-[56px]"
                title2ClassName="text-[38px] sm:text-[42px] md:text-6xl lg:text-7xl xl:text-[56px]"
              />

              <div className="space-y-4 sm:space-y-6">
                {aboutStoryData.paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="font-sans font-regular text-[15px] sm:text-[17px] lg:text-[19px] leading-[1.45] tracking-[-0.025em] text-muted">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            {/* Right Column (Desktop) / Bottom (Mobile): Residence Lounge Image */}
            <div className="w-full lg:pl-6">
              <div className="relative aspect-[16/11] sm:aspect-[16/10] lg:aspect-[16/11] xl:aspect-[4/3] w-full overflow-hidden rounded-[16px] sm:rounded-[8px] lg:rounded-[10px] bg-ink/5">
                <Image
                  src={aboutStoryData.image}
                  alt={aboutStoryData.alt}
                  fill
                  sizes="(min-width: 1280px) 42vw, (min-width: 1024px) 46vw, 100vw"
                  priority
                  className="object-cover transition-transform duration-700 ease-out hover:scale-[1.02]"
                />
              </div>
            </div>
          </div>
        </ViewReveal>
      </Container>
    </section>
  );
}

export default AboutHero;
