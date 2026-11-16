"use client";

import { useState, useEffect } from "react";
import { m, AnimatePresence } from "framer-motion";
import { Icon } from "@/components/ui/icon";
import { introLength } from "@/lib/intro";

export default function ScrollToTop() {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        // Show past 320px, hide below 260px. The gap (hysteresis) stops the button popping
        // in and out when the scroll position hovers around a single threshold.
        const toggleVisibility = () => {
            // Near the top it stays hidden whatever the intro's length (which only subtracts), so
            // skip measuring it: that read forces a layout, and at mount it lands mid-hydration.
            if (window.scrollY <= 260) return setIsVisible(false);
            // On the home page the page starts after the MacBook intro's stretch of scroll.
            const y = window.scrollY - introLength();
            setIsVisible((visible) => (visible ? y > 260 : y > 320));
        };

        // The first check waits a frame: reading the scroll position forces a style and layout pass,
        // and during hydration that pass would land inside the hydration task.
        const first = window.requestAnimationFrame(toggleVisibility);
        window.addEventListener("scroll", toggleVisibility, { passive: true });
        return () => {
            window.cancelAnimationFrame(first);
            window.removeEventListener("scroll", toggleVisibility);
        };
    }, []);

    const scrollToTop = () => {
        window.scrollTo({
            top: introLength(), // the top of the page, not back to the closed laptop
            behavior: "smooth",
        });
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <m.button
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={scrollToTop}
                    className="group fixed bottom-8 left-8 z-50 flex size-12 items-center justify-center rounded-full border border-border bg-background/80 shadow-lg backdrop-blur-sm transition-shadow duration-300 hover:shadow-e2"
                    aria-label="Scroll to top"
                >
                    <Icon name="arrow_upward" size={20} className="text-muted-foreground transition duration-300 group-hover:text-primary group-hover:drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
                </m.button>
            )}
        </AnimatePresence>
    );
}
