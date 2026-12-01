"use client";

import { m } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";

// Client-side navigation (no full page reload) with framer hover motion.
const MotionLink = m.create(Link);

export default function AvailableForWorkBadge() {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <MotionLink
            href="/contact"
            aria-label="Reach out"
                className="relative inline-flex cursor-pointer items-center gap-2.5 overflow-hidden rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-accent-text backdrop-blur-sm transition-[background-color,box-shadow] duration-300 hover:bg-primary/20 hover:shadow-lg hover:shadow-primary/20"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                whileHover={{
                    scale: 1.04,
                    transition: {
                        type: "spring",
                        stiffness: 400,
                        damping: 26
                    }
                }}
            >
                {/* Pulsing indicator dot */}
                <m.span
                    initial={false}
                    className="relative flex size-2 shrink-0"
                    animate={{
                        scale: isHovered ? 0.9 : 1
                    }}
                    transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 20
                    }}
                >
                    <span className="relative inline-flex size-2 rounded-full bg-primary"></span>
                </m.span>

                {/* Text container with smooth width transition */}
                <m.div
                    initial={false}
                    className="relative whitespace-nowrap"
                    animate={{
                        width: "auto"
                    }}
                    transition={{
                        duration: 0.25,
                        type: "spring",
                        stiffness: 300,
                        damping: 25
                    }}
                >
                    <m.span
                        initial={false}
                        animate={{
                            opacity: isHovered ? 0 : 1,
                            x: isHovered ? -10 : 0
                        }}
                        transition={{
                            duration: 0.2,
                            type: "spring",
                            stiffness: 300,
                            damping: 20
                        }}
                        className="inline-block"
                    >
                        Open to opportunities
                    </m.span>

                    <m.span
                        initial={false}
                        animate={{
                            opacity: isHovered ? 1 : 0,
                            x: isHovered ? 0 : 10
                        }}
                        transition={{
                            duration: 0.2,
                            type: "spring",
                            stiffness: 300,
                            damping: 20
                        }}
                        className="absolute inset-0 flex items-center gap-1.5"
                    >
                        Reach out
                        <m.div
                            initial={false}
                            animate={{
                                rotate: isHovered ? -10 : 0
                            }}
                            transition={{
                                duration: 0.3,
                                type: "spring",
                                stiffness: 400,
                                damping: 20
                            }}
                        >
                            <Icon name="mail" size={14} />
                        </m.div>
                    </m.span>
                </m.div>
        </MotionLink>
    );
}
