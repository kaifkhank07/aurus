"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { componyInfoData, useAssets } from "@/data";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, MessageCircle, X } from "lucide-react";


function PhoneCall() {
    const pulseRef = useRef<HTMLDivElement>(null);
    const assets = useAssets();

    const NUMBER = componyInfoData.mobile;

    useEffect(() => {
        if (!pulseRef.current) return;

        const ctx = gsap.context(() => {
            // Pulse animation.
            gsap.to(pulseRef.current, {
                scale: 1.2,
                opacity: 0.5,
                duration: 1,
                repeat: -1,
                yoyo: true,
                ease: "power1.inOut",
            });
        });

        return () => ctx.revert();
    }, []);

    return (
        <Link href={`tel:${NUMBER}`} aria-label="Call" className="block relative">
            <div className="relative aspect-square rounded-full shadow-lg cursor-pointer hover:opacity-80 transition-opacity duration-300">
                <div
                    ref={pulseRef}
                    className="absolute inset-0 rounded-full bg-[#01C501]/25"
                />

                <div className="relative p-3 bg-[#01C501] rounded-full shadow-lg cursor-pointer flex items-center justify-center">
                    <Image
                        src={assets.phonecall}
                        width={30}
                        height={30}
                        alt="Call Icon"
                    />
                </div>
            </div>
        </Link>
    );
}

function WhatsApp() {
    const assets = useAssets();

    const NUMBER = componyInfoData.whatsapp;
    const MESSAGE = componyInfoData.defaultWhatsAppMessage;

    const openChat = () => {
        const url = `https://wa.me/${NUMBER}?text=${encodeURIComponent(
            MESSAGE
        )}`;

        window.open(url, "_blank", "noopener,noreferrer");
    };

    return (
        <button
            type="button"
            onClick={openChat}
            className="bg-[#01C501] text-white p-3 rounded-full shadow-lg cursor-pointer hover:opacity-80 transition-opacity duration-300 flex items-center justify-center"
            aria-label="WhatsApp"
        >
            <Image
                src={assets.whatsapp}
                width={30}
                height={30}
                alt="WhatsApp Icon"
            />
        </button>
    );
}

function ScrollToTop() {
    const scrollToTop = () => {
        const win = window as typeof window & {
            lenis?: {
                scrollTo: (
                    target: number,
                    options?: { duration?: number }
                ) => void;
            };
        };

        if (win.lenis) {
            win.lenis.scrollTo(0);
        } else {
            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        }
    };

    return (
        <button
            type="button"
            onClick={scrollToTop}
            className="p-3 rounded-full text-[#B58A62] border border-[#B58A62] bg-[#FAF8F5]/90 backdrop-blur-xs cursor-pointer hover:text-[#8B5E3C] hover:border-[#8B5E3C] hover:bg-[#FAF8F5] transition-all duration-300 flex items-center justify-center shadow-md"
            aria-label="Scroll to top"
        >
            <ArrowUp size={24} />
        </button>
    );
}


export default function FloatingActions() {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const itemsRef = useRef<HTMLDivElement>(null);
    const hasMountedRef = useRef(false);

    useEffect(() => {
        if (!itemsRef.current) return;

        const items = itemsRef.current.querySelectorAll(".floating-action-item");
        if (!items.length) return;

        const ctx = gsap.context(() => {
            if (!hasMountedRef.current) {
                hasMountedRef.current = true;
                gsap.set(items, { autoAlpha: 0, x: 20, scale: 0.8 });
                return;
            }

            if (isOpen) {
                gsap.to(items, {
                    autoAlpha: 1,
                    x: 0,
                    scale: 1,
                    duration: 0.3,
                    stagger: 0.06,
                    ease: "back.out(1.4)",
                    overwrite: "auto",
                });
            } else {
                gsap.to(items, {
                    autoAlpha: 0,
                    x: 20,
                    scale: 0.8,
                    duration: 0.22,
                    stagger: { each: 0.04, from: "end" },
                    ease: "power2.in",
                    overwrite: "auto",
                });
            }
        }, menuRef);

        return () => ctx.revert();
    }, [isOpen]);

    return (
        <div
            ref={menuRef}
            className="fixed bottom-4 md:bottom-6 right-4 md:right-6 z-40 flex flex-row items-center gap-3 select-none pointer-events-auto"
        >
            <div
                ref={itemsRef}
                aria-hidden={!isOpen}
                inert={!isOpen ? true : undefined}
                className={`flex flex-row items-center gap-3 ${isOpen ? "pointer-events-auto" : "pointer-events-none"
                    }`}
            >
                <div className="floating-action-item opacity-0 invisible">
                    <WhatsApp />
                </div>
                <div className="floating-action-item opacity-0 invisible">
                    <PhoneCall />
                </div>
                {/* <div className="floating-action-item opacity-0 invisible">
                    <ScrollToTop />
                </div> */}
            </div>

            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-label={isOpen ? "Close quick actions" : "Open quick actions"}
                aria-expanded={isOpen}
                className="p-3 rounded-full bg-[#20211E] text-[#FAF8F5] border border-[#B58A62]/40 shadow-lg cursor-pointer hover:bg-[#2f302c] transition-colors duration-200 flex items-center justify-center"
            >
                {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
            </button>
        </div>
    );
}