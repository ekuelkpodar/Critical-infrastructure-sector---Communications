// The 36 modules, organised into seven navigation groups. `n` is the module number in the specification.
export type Module = { n: number; href: string; title: string; purpose: string; icon: string };
export type NavGroup = { key: string; title: string; blurb: string; modules: Module[] };

export const NAV: NavGroup[] = [
  { key: "explore", title: "Explore", blurb: "Start here: the sector at a glance, on the map and as a network of ideas.", modules: [
    { n: 1, href: "/overview", title: "National Overview", purpose: "Executive communications sector dashboard", icon: "LayoutDashboard" },
    { n: 2, href: "/ecosystem", title: "Industry Ecosystem", purpose: "Interactive industry structure", icon: "Network" },
    { n: 12, href: "/atlas", title: "Geographic Atlas", purpose: "Aggregated geographic industry statistics", icon: "Map" },
    { n: 20, href: "/graph", title: "Knowledge Graph", purpose: "Interactive semantic relationships", icon: "Share2" },
    { n: 19, href: "/cross-sector", title: "Cross-Sector Dependencies", purpose: "Connections to other infrastructure sectors", icon: "Waypoints" },
  ]},
  { key: "industry", title: "Industry", blurb: "What the sector provides, the spectrum and networks it runs on, and who takes part.", modules: [
    { n: 3, href: "/industries", title: "Communications Industries", purpose: "NAICS telecommunications, broadcasting and data industries", icon: "Factory" },
    { n: 4, href: "/spectrum", title: "Spectrum Encyclopedia", purpose: "Radio frequency bands and the services they carry", icon: "Radio" },
    { n: 5, href: "/broadband", title: "Broadband Intelligence", purpose: "Household adoption and network availability", icon: "Wifi" },
    { n: 6, href: "/segments/wireline", title: "Wireline Networks", purpose: "Fiber, copper and the public switched network", icon: "Cable" },
    { n: 7, href: "/segments/wireless", title: "Wireless Networks", purpose: "Cellular, 5G and land mobile radio", icon: "RadioTower" },
    { n: 8, href: "/segments/satellite", title: "Satellite Communications", purpose: "GEO, LEO and ground segments", icon: "Satellite" },
    { n: 9, href: "/segments/cable", title: "Cable Networks", purpose: "Hybrid fiber-coax broadband and video", icon: "Tv" },
    { n: 10, href: "/segments/broadcasting", title: "Broadcasting", purpose: "Radio and television broadcasting and alerting", icon: "Antenna" },
    { n: 11, href: "/facilities", title: "Network Facility Taxonomy", purpose: "Educational profiles of generic facility types", icon: "Building2" },
    { n: 13, href: "/organizations", title: "Corporate Ecosystem", purpose: "Public company and organization profiles", icon: "Landmark" },
  ]},
  { key: "intelligence", title: "Intelligence", blurb: "Statistics, supply chains, consumers and the economy - each number with its source.", modules: [
    { n: 14, href: "/supply-chain", title: "Supply Chain Intelligence", purpose: "Industry-level value chain relationships", icon: "GitBranch" },
    { n: 15, href: "/raw-materials", title: "Critical Inputs", purpose: "Spectrum, fiber, power, chips and other dependencies", icon: "Mountain" },
    { n: 16, href: "/statistics", title: "Adoption Statistics", purpose: "Household Internet subscription statistics", icon: "BarChart3" },
    { n: 17, href: "/consumer", title: "Consumer Intelligence", purpose: "Complaints and consumer prices", icon: "Users" },
    { n: 18, href: "/economy", title: "Economic Intelligence", purpose: "Establishments, employment, payroll and prices", icon: "TrendingUp" },
    { n: 26, href: "/availability", title: "Broadband Availability", purpose: "Where fixed broadband was available, by state", icon: "Signal" },
  ]},
  { key: "security", title: "Security and Reliability", blurb: "How operators keep networks secure, reliable and ready for emergencies.", modules: [
    { n: 21, href: "/technology", title: "Network Technology", purpose: "Access, transport, core and operations systems", icon: "Cpu" },
    { n: 22, href: "/cyber", title: "Cybersecurity Intelligence", purpose: "Threats to communications networks, defensively explained", icon: "ShieldAlert" },
    { n: 23, href: "/cyber-defense", title: "Cyber Defense Center", purpose: "Defensive controls and implementation guidance", icon: "ShieldCheck" },
    { n: 24, href: "/physical-security", title: "Physical Security", purpose: "Protective security principles", icon: "Lock" },
    { n: 25, href: "/network-reliability", title: "Network Reliability", purpose: "Outage prevention and restoration engineering", icon: "HardHat" },
    { n: 27, href: "/incidents", title: "Incident Intelligence", purpose: "Lessons from outages, cyber incidents and disasters", icon: "History" },
    { n: 28, href: "/regulations", title: "Regulatory Intelligence", purpose: "Laws, standards and guidance", icon: "Scale" },
    { n: 29, href: "/emergency", title: "Emergency Preparedness", purpose: "Preparedness and recovery education", icon: "Siren" },
    { n: 30, href: "/resilience", title: "Resilience Intelligence", purpose: "Business and operational resilience", icon: "LifeBuoy" },
  ]},
  { key: "research", title: "Research and Simulation", blurb: "Experiment with fictional systems and follow the research.", modules: [
    { n: 31, href: "/simulation", title: "Simulation Laboratory", purpose: "Synthetic educational simulations", icon: "Activity" },
    { n: 32, href: "/research", title: "Research Intelligence", purpose: "Papers, reports and scientific developments", icon: "BookOpen" },
    { n: 33, href: "/emerging-tech", title: "Emerging Technologies", purpose: "Open RAN, 6G, direct-to-device, post-quantum and more", icon: "Rocket" },
  ]},
  { key: "learn", title: "Learn", blurb: "Courses, quizzes and things to share.", modules: [
    { n: 34, href: "/academy", title: "Learning Academy", purpose: "Interactive educational courses", icon: "GraduationCap" },
    { n: 35, href: "/reports", title: "Reports and Sharing", purpose: "Publish and export educational insights", icon: "FileText" },
  ]},
  { key: "data", title: "Data and Administration", blurb: "Where every number comes from, and how it is reviewed.", modules: [
    { n: 36, href: "/data", title: "Data and Methodology", purpose: "Dataset sources, definitions and limitations", icon: "Database" },
  ]},
];

export const EXTRA_LINKS = [
  { href: "/best-practices", title: "CSRIC Best Practices", purpose: "Search the FCC advisory councils' voluntary practices", icon: "ListChecks" },
  { href: "/assistant", title: "Communications Intelligence Assistant", purpose: "Ask questions answered from Atlas content", icon: "MessagesSquare" },
  { href: "/assessment", title: "Security Maturity Self-Assessment", purpose: "Private, voluntary organisational self-assessment", icon: "ClipboardCheck" },
];

export const ALL_MODULES: Module[] = NAV.flatMap((g) => g.modules);

export function findModule(pathname: string): { group: NavGroup; module: Module } | null {
  let best: { group: NavGroup; module: Module } | null = null;
  for (const group of NAV) for (const module of group.modules) {
    if (pathname === module.href || pathname.startsWith(module.href + "/")) {
      if (!best || module.href.length > best.module.href.length) best = { group, module };
    }
  }
  return best;
}
