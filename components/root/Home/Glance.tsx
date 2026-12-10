import Image from "next/image";

import FadeIn from "@/components/root/FadeIn";
import { StaggerGroup, StaggerItem } from "@/components/root/StaggerGroup";

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?q=80&w=1200&auto=format&fit=crop`;

const stats = [
  {
    value: "8+ Years",
    label: "Delivering IT Excellence",
    image: unsplash("1517694712202-14dd9538aa97"),
  },
  {
    value: "20+ Brands",
    label: "Strategic Partnerships",
    image: unsplash("1552664730-d307ca884978"),
  },
  {
    value: "30+ Clients",
    label: "Enterprise Level",
    image: unsplash("1454165804606-c3d57bc86b40"),
  },
  {
    value: "80+ Projects",
    label: "Running per Year",
    image: unsplash("1460925895917-afdab827c52f"),
  },
];

export default function Glance() {
  return (
    <section
      id="glance"
      aria-labelledby="glance-heading"
      className="relative w-full px-4 py-20 lg:px-28 lg:py-28"
    >
      <Image
        src={"/elements/grid.svg"}
        alt=""
        aria-hidden
        fill
        className="z-0 object-cover object-center opacity-30"
      />

      <FadeIn className="relative z-10 flex flex-col items-center gap-3 text-center">
        <h2
          id="glance-heading"
          className="text-primary flex items-baseline gap-[0.3em] text-3xl font-semibold lg:text-5xl"
        >
          {/* The logo's letters span 20.7%–95.6% of the image height (the
              swoosh fills the top). At 0.93em tall the letters match the
              text's cap height (~0.7em); the 0.04em shift puts their bottom,
              not the image's, on the text baseline. */}
          <Image
            src={"/images/logo.png"}
            alt="TAM"
            width={4730}
            height={2187}
            className="relative top-[0.04em] h-[0.93em] w-auto"
            sizes="(max-width: 1024px) 80px, 125px"
          />
          at a Glance
        </h2>
        <p className="text-primary max-w-2xl text-sm lg:text-base">
          &ldquo;We believe that{" "}
          <strong className="text-accent font-semibold">commitment</strong>{" "}
          builds <strong className="text-accent font-semibold">trust</strong>.
          <br className="hidden sm:block" /> Our clients are our partners in
          growth and long-term success.&rdquo;
        </p>
      </FadeIn>

      <StaggerGroup
        as="ul"
        className="relative z-10 mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-2 sm:grid-cols-2 lg:mt-12"
      >
        {stats.map((stat, i) => (
          <StaggerItem
            key={stat.value}
            as="li"
            index={i}
            direction="up"
            className="group relative flex h-36 items-center justify-center overflow-hidden lg:h-48"
          >
            <Image
              src={stat.image}
              alt=""
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 512px"
            />
            <div className="absolute inset-0 bg-slate-950/65" aria-hidden />
            <div className="relative text-center text-white">
              <p className="text-3xl font-bold lg:text-4xl">{stat.value}</p>
              <p className="mt-1 text-base lg:text-xl">{stat.label}</p>
            </div>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  );
}
