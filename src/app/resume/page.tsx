import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import PrintButton from "@/components/PrintButton";

const display = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-resume-display",
});

const sans = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-resume-sans",
});

export const metadata: Metadata = {
  title: {
    absolute: "Donald Ernst J. Rosales — Resume",
  },
  description:
    "Resume of Donald Ernst J. Rosales, a 4th-year BS Information Technology student in Bacolod City open to QA, customer service, and content writing roles.",
};

const sections = [
  { href: "#summary", label: "Summary" },
  { href: "#experience", label: "Experience" },
  { href: "#skills", label: "Skills" },
  { href: "#education", label: "Education" },
];

const jobs = [
  {
    title: "Quality Assurance Specialist",
    focus: "Website UI, features, and functionality",
    org: "G.O. Green Ent. Inc.",
    dates: "2025 — Present",
    points: [
      "Perform quality assurance testing on website user interface and general functions.",
      "Identify and report bugs and issues to ensure a smooth user experience.",
      "Collaborate with the IT team to maintain website quality standards.",
      "Tested e-commerce sites, mainly for login and checkout issues.",
      "Used Trello as a reporting tool and for recordkeeping.",
      "Made test automation scripts for edge cases (Vitest, Cursor, Selenium, and Playwright).",
      "Ran end-to-end testing for other possible issues that may not be accounted for.",
      "Created a site user manual and business logic.",
      "Made a systems flowchart for major website functions.",
    ],
  },
  {
    title: "I.T. Maintenance Specialist",
    focus: "Technical support and upkeep",
    org: "G.O. Green Ent. Inc.",
    dates: "2023 — 2025",
    points: [
      "Handled IT maintenance tasks and technical support within the company.",
      "Supported the day-to-day technology needs of the organization.",
      "Hands-on repair and troubleshooting.",
      "Software installation and hardware upgrades.",
    ],
  },
  {
    title: "Team Leader",
    focus: "Product Development Department",
    org: "G.O. Green Ent. Inc.",
    dates: "2018 — 2023",
    points: [
      "Led team members in the Product Development Department.",
      "Coordinated tasks and ensured timely delivery of content and product-related outputs.",
      "Planned meetings that develop core skills and tackle current team issues.",
    ],
  },
  {
    title: "Content Writer",
    focus: "Product Development Department",
    org: "G.O. Green Ent. Inc.",
    dates: "2017 — 2018",
    points: [
      "Created product-related content for the company.",
      "Contributed to product development initiatives through clear and accurate written materials.",
    ],
  },
  {
    title: "Customer Assistance Personnel",
    focus: "On-the-job training",
    org: "Smart Communications, Bacolod City",
    dates: "2016 — 2017",
    points: [
      "Assisted customers with inquiries and service-related concerns.",
      "Gained practical experience in customer support operations.",
    ],
  },
  {
    title: "Freelance Computer Technician",
    focus: "Home-based, by referral",
    org: "Individual clients",
    dates: "By referral",
    points: [
      "Provided computer troubleshooting and technical support services to individual clients.",
    ],
  },
];

const skillGroups = [
  {
    label: "Technical",
    items: [
      "Quality assurance and website testing, covering UI, UX, and functionality",
      "Minor programming and network application",
      "IT maintenance and technical support",
      "Computer troubleshooting, hardware and software",
      "Technical content writing",
    ],
  },
  {
    label: "Working style",
    items: [
      "Customer assistance by email and chat",
      "Strong written English",
      "Adaptable and dependable",
    ],
  },
];

const schools = [
  {
    name: "University of St. La Salle",
    place: "Bacolod City",
    credential: "Bachelor of Science in Information Technology",
    note: "4th-year undergraduate student",
  },
  {
    name: "Mansilingan Agro-Industrial High School",
    credential: "Secondary education",
  },
  {
    name: "A. L. Jayme Elementary School",
    credential: "Elementary education",
  },
];

export default function ResumePage() {
  return (
    <div
      className={`${display.variable} ${sans.variable} resume-sheet flex min-h-screen w-full flex-1 flex-col scroll-smooth lg:flex-row`}
      style={{ fontFamily: "var(--font-resume-sans), sans-serif" }}
    >
      <aside className="resume-ink text-[#f3eee4] lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[22.5rem] lg:shrink-0 lg:flex-col lg:justify-between lg:overflow-y-auto">
        <div className="px-7 py-10 sm:px-10 lg:px-9 lg:py-12">
          <p className="text-[0.72rem] font-medium uppercase tracking-[0.22em] text-[#e4c39a]">
            Curriculum vitae
          </p>
          <h1 className="resume-display mt-5 text-[2.65rem] leading-[0.92] font-medium tracking-tight text-[#f7f2ea] sm:text-5xl">
            Donald Ernst
            <span className="mt-1 block">J. Rosales</span>
          </h1>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#d9cfc3]">
            4th-year BS Information Technology student in Bacolod City. Open to
            QA engineering, non-voice customer service, and content writing.
          </p>

          <ul className="mt-8 space-y-2 text-sm">
            <li>
              <a
                href="tel:+639218775158"
                className="underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4c39a]"
              >
                0921-877-5158
              </a>
            </li>
            <li>
              <a
                href="mailto:doer.rosales@gmail.com"
                className="break-all underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4c39a]"
              >
                doer.rosales@gmail.com
              </a>
            </li>
          </ul>

          <nav aria-label="Resume sections" className="print:hidden mt-10">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:flex-col lg:gap-3">
              {sections.map((section) => (
                <li key={section.href}>
                  <a
                    href={section.href}
                    className="text-[0.72rem] font-medium uppercase tracking-[0.16em] text-[#cbbba8] transition hover:text-[#f7f2ea] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e4c39a]"
                  >
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <PrintButton />
        </div>
      </aside>

      <div className="resume-paper flex-1 text-[#241c16]">
        <div className="mx-auto max-w-3xl px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
          <section id="summary" className="scroll-mt-8">
            <p className="text-[0.72rem] font-medium uppercase tracking-[0.2em] text-[#8d6844]">
              Professional summary
            </p>
            <p className="resume-display mt-4 text-[1.65rem] leading-snug font-medium tracking-tight text-[#1c1712] sm:text-3xl">
              Open to QA engineering, non-voice customer service, and content
              writing.
            </p>
            <p className="mt-5 max-w-2xl text-[1.02rem] leading-relaxed text-[#4e453c]">
              Results-oriented IT professional and 4th-year BS Information
              Technology student with progressive experience in quality
              assurance, IT support, team leadership, and technical
              documentation. Skilled in website and e-commerce testing, bug
              reporting, test automation, system flowcharting, and user manual
              creation. Proven ability to support end-users and collaborate
              effectively. Open to opportunities as a QA Engineer, Non-Voice
              Customer Service Representative, or Content Writer.
            </p>
          </section>

          <section id="experience" className="scroll-mt-8 mt-16">
            <p className="text-[0.72rem] font-medium uppercase tracking-[0.2em] text-[#8d6844]">
              Work experience
            </p>
            <ol className="mt-6">
              {jobs.map((job, index) => (
                <li
                  key={`${job.title}-${job.dates}`}
                  className="grid grid-cols-[2.5rem_1fr] gap-3 border-t border-[#d9d0c1] py-7 sm:grid-cols-[3.25rem_1fr] sm:gap-5"
                >
                  <span className="pt-1 font-mono text-xs tracking-wider text-[#8d6844]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                      <h2 className="resume-display text-[1.65rem] leading-tight font-medium tracking-tight">
                        {job.title}
                      </h2>
                      <p className="shrink-0 text-sm text-[#6d6256]">{job.dates}</p>
                    </div>
                    <p className="mt-1 text-sm text-[#5c5146]">
                      {job.org}
                      <span className="text-[#b3a594]"> · </span>
                      {job.focus}
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      {job.points.map((point) => (
                        <li
                          key={point}
                          className="grid grid-cols-[0.7rem_1fr] gap-3 text-[0.98rem] leading-relaxed text-[#3f362e]"
                        >
                          <span
                            aria-hidden
                            className="mt-[0.7rem] block h-px bg-[#c4a574]"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="skills" className="scroll-mt-8 mt-16">
            <p className="text-[0.72rem] font-medium uppercase tracking-[0.2em] text-[#8d6844]">
              Core skills
            </p>
            <div className="mt-6 grid gap-10 sm:grid-cols-2">
              {skillGroups.map((group) => (
                <div key={group.label}>
                  <h2 className="resume-display text-2xl font-medium tracking-tight">
                    {group.label}
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="border-t border-[#d9d0c1] pt-3 text-[0.98rem] leading-relaxed text-[#3f362e]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section id="education" className="scroll-mt-8 mt-16">
            <p className="text-[0.72rem] font-medium uppercase tracking-[0.2em] text-[#8d6844]">
              Education
            </p>
            <ul className="mt-6">
              {schools.map((school) => (
                <li
                  key={school.name}
                  className="border-t border-[#d9d0c1] py-6"
                >
                  <h2 className="resume-display text-[1.55rem] leading-tight font-medium tracking-tight">
                    {school.name}
                  </h2>
                  <p className="mt-1 text-[0.98rem] text-[#3f362e]">
                    {school.credential}
                    {school.place ? (
                      <>
                        <span className="text-[#b3a594]"> · </span>
                        {school.place}
                      </>
                    ) : null}
                  </p>
                  {school.note ? (
                    <p className="mt-1 text-sm text-[#6d6256]">{school.note}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
