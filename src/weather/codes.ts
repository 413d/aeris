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

const SKY_LABELS: Record<SkyKind, string> = {
  clear: "ясно",
  partly: "малооблачно",
  cloudy: "облачно",
  overcast: "пасмурно",
  fog: "туман",
  drizzle: "морось",
  rain: "дождь",
  snow: "снег",
  thunder: "гроза",
}

const PRECIPITATION_SEVERITY: Record<SkyKind, number> = {
  clear: 0,
  partly: 0,
  cloudy: 0,
  overcast: 0,
  fog: 0,
  drizzle: 1,
  rain: 2,
  snow: 3,
  thunder: 4,
}

export function skyKind(code: number | null): SkyKind {
  if (code === null) return "overcast"
  return CODE_TO_SKY[code] ?? "overcast"
}

export function skyLabel(kind: SkyKind): string
export function skyLabel(kind: string): string
export function skyLabel(kind: string): string {
  return SKY_LABELS[kind as SkyKind]
}

export function precipitationSeverity(kind: SkyKind): number {
  return PRECIPITATION_SEVERITY[kind]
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

  return kinds[0]!
}
