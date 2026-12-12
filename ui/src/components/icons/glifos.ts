// Glifos copiados de codex.dc.html (viewBox 0 0 24 24, trazo 1.5 aplicado en IconTile).
// Lucide no tiene equivalentes exactos (escudo con check, cuarentena, cpu/ram/disco/procesos).
export const icons = {
  gauge: ['<path d="M4 16a8 8 0 1116 0"/>', '<path d="M12 16l4-4"/>'],
  monitor: ['<rect x="4" y="5" width="16" height="11" rx="2"/>', '<path d="M2 20h20"/>'],
  clock: ['<circle cx="12" cy="12" r="9"/>', '<path d="M12 7v5l3 2"/>'],
  plan: ['<path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11"/>'],
  approve: ['<rect x="5" y="4" width="14" height="17" rx="2"/>', '<path d="M9 13l2 2 4-4"/>'],
  quarantine: ['<rect x="3" y="5" width="18" height="5" rx="1"/>', '<path d="M5 10v9h14v-9M10 14h4"/>'],
  shield: ['<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/>', '<path d="M9 12l2 2 4-4"/>'],
  cpu: ['<rect x="5" y="5" width="14" height="14" rx="2"/>', '<rect x="9" y="9" width="6" height="6"/>'],
  ram: ['<rect x="3" y="7" width="18" height="10" rx="2"/>', '<path d="M7 11v2M11 11v2M15 11v2"/>'],
  disk: ['<rect x="3" y="6" width="18" height="12" rx="2"/>', '<circle cx="17" cy="12" r="1.5"/>'],
  process: ['<path d="M4 6h10M4 12h10M4 18h10M18 6v12"/>'],
  trash: ['<path d="M4 6h16M7 6V4h10v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/>'],
  box: ['<path d="M4 8h16v12H4zM8 8V5h8v3M9 12h6"/>'],
  warning: ['<path d="M12 3l9 17H3z"/>', '<path d="M12 9v5M12 17h.01"/>'],
  key: ['<circle cx="8" cy="12" r="4"/>', '<path d="M12 12h9M18 12v3"/>'],
  config: ['<rect x="5" y="8" width="14" height="11" rx="3"/>', '<path d="M12 8V4M9 13h.01M15 13h.01"/>'],
  git: [
    '<circle cx="6" cy="6" r="2"/>',
    '<circle cx="6" cy="18" r="2"/>',
    '<circle cx="18" cy="8" r="2"/>',
    '<path d="M6 8v8M18 10c0 4-6 3-12 6"/>',
  ],
  db: ['<ellipse cx="12" cy="6" rx="8" ry="3"/>', '<path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/>'],
  services: ['<rect x="3" y="4" width="18" height="6" rx="1"/>', '<rect x="3" y="14" width="18" height="6" rx="1"/>'],
  lock: ['<rect x="5" y="11" width="14" height="10" rx="2"/>', '<path d="M8 11V8a4 4 0 018 0v3"/>'],
  play: ['<path d="M9 6l10 6-10 6z"/>'],
  slash: ['<path d="M4 20L20 4"/>'],
} as const;

export type IconName = keyof typeof icons;
