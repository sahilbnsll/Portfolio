import ScrollComic from "@/components/ui/scroll-comic";
import { PROJECTS } from "@/lib/projects";

export default function Comic() {
  return (
    <ScrollComic
      label="Chapter one: how I work"
      title="Sahil"
      photos={{
        wide: { src: "/img/sahil11.jpeg", alt: "A mountain highway under snow peaks" },
        face: { src: "/img/sahil13.jpeg", alt: "Sahil Bansal looking up into a courtyard hung with prayer flags" },
      }}
      captions={{
        open: "Chapter I. Every system starts the same way: an empty AWS account and bad weather in the forecast.",
        walk: "So I open a terminal and start walking.",
        page: "Then the page comes in. Usually at 3 a.m.",
        intro: "I'm Sahil. I build and run platforms on AWS and Kubernetes: at Qapita, Capgemini, Buyogo, and now BNY Finserv.",
        build: "Module by module, the platform takes shape. Mostly in Terraform.",
        light: "Until one small light is all that's left to watch: the one that says it's live.",
      }}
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
