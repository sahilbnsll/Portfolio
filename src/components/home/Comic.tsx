import InkwellScrollComic from "@/components/ui/inkwell-scroll-comic";
import { PROJECTS } from "@/lib/projects";

export default function Comic() {
  return (
    <InkwellScrollComic
      label="Chapter one: how I work"
      name="Sahil"
      photos={{
        wide: { src: "/img/sahil11.jpeg", alt: "A mountain highway under snow peaks", w: 3215, h: 4532, fx: 0.5, fy: 0.42 },
        face: { src: "/img/sahil3.jpeg", alt: "Sahil Bansal looking up", w: 900, h: 1600, fx: 0.6, fy: 0.4 },
      }}
      captions={[
        "Chapter I. Every system starts the same way: an empty AWS account and bad weather in the forecast.",
        "So I open a terminal and start walking.",
        "Then the page comes in. Usually at 3 a.m.",
        "I'm Sahil. I build and run platforms on AWS and Kubernetes: at Qapita, Capgemini, Buyogo, and now BNY Finserv.",
        "Module by module, the platform takes shape. Mostly in Terraform.",
        "Until one small light is all that's left to watch: the one that says it's live.",
      ]}
      terminals={{
        first: ["$ terraform init", "Initializing modules...", "- network, iam, eks", "Terraform has been initialized."],
        second: ["$ terraform apply", "Plan: 42 to add, 0 to change", "Apply complete! Resources: 42 added."],
      }}
      outro={{
        eyebrow: "Chapter II — Selected work",
        title: (
          <>
            Platforms that paid for themselves, <span className="italic">and then some.</span>
          </>
        ),
        link: { label: `All ${PROJECTS.length} case studies`, href: "/projects" },
      }}
    />
  );
}
