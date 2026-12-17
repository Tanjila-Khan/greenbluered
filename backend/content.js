/** Public site content served to the portfolio frontend. */

export function getSite(email) {
  return {
    name: "greenbluered studio",
    email,
    marquee: [
      "3D & WebGL",
      "Brand & logos",
      "Motion",
      "Design systems",
      "Generative art",
      "Playful launches",
    ],
    stats: [
      { value: "8", label: "Years in interactive design" },
      { value: "40+", label: "Sites and launches shipped" },
      { value: "5", label: "Disciplines under one roof" },
      { value: "<24h", label: "Typical reply time" },
    ],
    projects: [
      {
        title: "Neon Atlas",
        description: "Interactive map story",
        style: "flow",
        palette: "aurora",
        year: "2026",
        tags: ["WebGL", "Data"],
      },
      {
        title: "Pulse",
        description: "Live music visualiser",
        style: "rings",
        palette: "ember",
        year: "2026",
        tags: ["Audio", "Canvas"],
      },
      {
        title: "Tidepool",
        description: "Brand identity system",
        style: "blobs",
        palette: "tide",
        year: "2025",
        tags: ["Identity", "Motion"],
      },
      {
        title: "Gridwork",
        description: "Design system and docs",
        style: "grid",
        palette: "aurora",
        year: "2025",
        tags: ["Systems", "A11y"],
      },
      {
        title: "Lumen",
        description: "Product launch microsite",
        style: "flow",
        palette: "ember",
        year: "2025",
        tags: ["3D", "Launch"],
      },
      {
        title: "Kiln",
        description: "Ceramics studio shop",
        style: "blobs",
        palette: "aurora",
        year: "2024",
        tags: ["Commerce", "Brand"],
      },
    ],
  };
}

export const PROJECT_TYPES = [
  "3D / WebGL experience",
  "Brand identity",
  "Motion and media",
  "Website or design system",
];

export const TIMELINES = ["Within 1 month", "1 to 3 months", "Flexible"];
