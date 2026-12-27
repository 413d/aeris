export type SkyKind = "clear" | "partly" | "cloudy" | "overcast" | "fog" | "drizzle" | "rain" | "snow" | "thunder"

const CODE_TO_SKY: Record<number, SkyKind> = {
  0: "clear",
  1: "partly",
  2: "cloudy",
  3: "overcast",
  45: "fog",
  48: "fog",
  51: "drizzle",
  53: "drizzle",
  55: "drizzle",
  56: "drizzle",
  57: "drizzle",
  61: "rain",
  63: "rain",
  65: "rain",
  66: "rain",
  67: "rain",
  80: "rain",
  81: "rain",
  82: "rain",
  71: "snow",
  73: "snow",
  75: "snow",
  77: "snow",
  85: "snow",
  86: "snow",
  95: "thunder",
  96: "thunder",
  99: "thunder",
}

const SKY: Record<SkyKind, { label: string; severity: number }> = {
  clear: { label: "ясно", severity: 0 },
  partly: { label: "малооблачно", severity: 0 },
  cloudy: { label: "облачно", severity: 0 },
  overcast: { label: "пасмурно", severity: 0 },
  fog: { label: "туман", severity: 0 },
  drizzle: { label: "морось", severity: 1 },
  rain: { label: "дождь", severity: 2 },
  snow: { label: "снег", severity: 3 },
  thunder: { label: "гроза", severity: 4 },
}

export function skyKind(code: number | null): SkyKind {
  if (code === null) return "overcast"
  return CODE_TO_SKY[code] ?? "overcast"
}

export function skyLabel(kind: SkyKind): string {
  return SKY[kind].label
}

export function precipitationSeverity(kind: SkyKind): number {
  return SKY[kind].severity
}

export function dominantKind(kinds: SkyKind[]): SkyKind {
  if (kinds.length === 0) return "overcast"

  let strongest: SkyKind | null = null
  let maxSeverity = 0
  for (const kind of kinds) {
    const sev = precipitationSeverity(kind)
    if (sev > maxSeverity) {
      maxSeverity = sev
      strongest = kind
    }
  }
  if (strongest !== null) return strongest

  const counts = new Map<SkyKind, number>()
  let maxCount = 0
  for (const kind of kinds) {
    const count = (counts.get(kind) ?? 0) + 1
    counts.set(kind, count)
    if (count > maxCount) {
      maxCount = count
    }
  }

  for (const kind of kinds) {
    if (counts.get(kind) === maxCount) {
      return kind
    }
  }

  return kinds[0] ?? "overcast"
}
