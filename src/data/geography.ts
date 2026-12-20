import { countries, regions } from "country-data";

const aliases: Record<string, string> = {
  us: "unitedstates",
  unitedstatesofamerica: "unitedstates",
  koreasouth: "korearepublicof",
  southkorea: "korearepublicof",
  koreanorth: "koreademocraticpeoplesrepublicof",
  northkorea: "koreademocraticpeoplesrepublicof",
  congokinshasa: "democraticrepublicofcongo",
  demrepcongo: "democraticrepublicofcongo",
  congobrazzaville: "republicofcongo",
  congo: "republicofcongo",
  bosniaandherz: "bosniaandherzegovina",
  centralafricanrep: "centralafricanrepublic",
  dominicanrep: "dominicanrepublic",
  eqguinea: "equatorialguinea",
  czechia: "czechrepublic",
  russia: "russianfederation",
  iran: "iranislamicrepublicof",
  syria: "syrianarabrepublic",
  bolivia: "boliviaplurinationalstateof",
  venezuela: "venezuelabolivarianrepublicof",
  westbankandgaza: "palestinianterritoryoccupied",
  palestine: "palestinianterritoryoccupied",
  taiwan: "taiwanprovinceofchina",
  tanzania: "tanzaniaunitedrepublicof",
  brunei: "bruneidarussalam",
  micronesia: "micronesiafederatedstatesof",
  burma: "myanmar",
  eswatini: "swaziland",
  laos: "laopeoplesdemocraticrepublic",
  moldova: "moldova",
  ivorycoast: "cotedivoire",
  macedonia: "macedoniatheformeryugoslavrepublicof",
  northmacedonia: "macedoniatheformeryugoslavrepublicof",
  vaticancity: "vaticancitystate",
  democraticrepublicofthecongo: "democraticrepublicofcongo",
  republicofthecongo: "republicofcongo",
  westernsahara: "westernsahara",
  easttimor: "timorlestedemocraticrepublicof",
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const continentRegions = {
  Africa: ["centralAfrica", "northAfrica", "southernAfrica", "eastAfrica", "westAfrica"],
  Antarctica: [],
  Asia: ["centralAsia", "southernAsia", "southeastAsia", "eastAsia", "westernAsia"],
  Europe: ["northernEurope", "southernEurope", "easternEurope", "westernEurope"],
  "North America": ["centralAmerica", "northernAmerica", "caribbean"],
  Oceania: ["australia", "melanesia", "micronesia", "polynesia"],
  "South America": ["southAmerica"],
} as const satisfies Record<string, readonly (keyof typeof regions)[]>;

const continentByName = new Map<string, string>();
Object.entries(continentRegions).forEach(([continent, regionNames]) => {
  regionNames.forEach((regionName) => {
    regions[regionName].countries.forEach((countryCode) => {
      const country = countries[countryCode];
      if (country) continentByName.set(normalize(country.name), continent);
    });
  });
});

export const CONTINENT_NAMES = Object.keys(continentRegions).sort((left, right) =>
  left.localeCompare(right),
).concat("Other");

export function getContinentLabel(continent: string): string {
  return continent === "Other" ? "Sonstige / offene See" : continent;
}

export function canonicalCountryKey(name: string): string {
  const key = normalize(name);
  return aliases[key] ?? key;
}

export function getContinent(name: string): string {
  const key = canonicalCountryKey(name);
  if (key === "antarctica") return "Antarctica";
  return continentByName.get(key) ?? "Other";
}

export function getContinentColor(continent: string): string {
  const colors: Record<string, string> = {
    Africa: "#e78b83",
    Antarctica: "#a9b5c8",
    Asia: "#7b93e5",
    Europe: "#39a889",
    "North America": "#d3a449",
    Oceania: "#55a8bd",
    "South America": "#d879b1",
  };
  return colors[continent] ?? "#a8afbd";
}

export const HEATMAP_PALETTES = {
  Viridis: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
  Plasma: ["#0d0887", "#7e03a8", "#cc4778", "#f89540", "#f0f921"],
  Cividis: ["#00204c", "#414d6b", "#7d7c78", "#bcae6c", "#fee838"],
  Inferno: ["#000004", "#57106e", "#bc3754", "#f98e09", "#fcffa4"],
} as const;
