import React from "react";
import type { LucideProps } from "lucide-react";
import { DATA_ICONS, resolveIconName } from "@/lib/lucide-icons";

const fallback = <div style={{ background: "#ddd", width: 24, height: 24 }} />;

interface IconProps extends Omit<LucideProps, "ref"> {
  name: string;
}

/** An icon named in a data file (see DATA_ICONS for the names that are available). */
const Icon = ({ name, ...props }: IconProps) => {
  const iconName = resolveIconName(name);
  const IconComponent = iconName ? DATA_ICONS[iconName] : undefined;
  if (!IconComponent) return fallback;
  return <IconComponent {...props} />;
};

export default Icon;
