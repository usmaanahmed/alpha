// The famous cities of Pakistan, 10 for every province and territory.
// Used by the city picker of the employee form.

export interface CityGroup {
  province: string
  cities: string[]
}

export const pakistanCityGroups: CityGroup[] = [
  {
    province: "Punjab",
    cities: [
      "Lahore",
      "Faisalabad",
      "Rawalpindi",
      "Multan",
      "Gujranwala",
      "Sialkot",
      "Bahawalpur",
      "Sargodha",
      "Sahiwal",
      "Gujrat",
    ],
  },
  {
    province: "Sindh",
    cities: [
      "Karachi",
      "Hyderabad",
      "Sukkur",
      "Larkana",
      "Nawabshah",
      "Mirpur Khas",
      "Jacobabad",
      "Shikarpur",
      "Khairpur",
      "Thatta",
    ],
  },
  {
    province: "Khyber Pakhtunkhwa",
    cities: [
      "Peshawar",
      "Mardan",
      "Abbottabad",
      "Mingora",
      "Kohat",
      "Dera Ismail Khan",
      "Swabi",
      "Nowshera",
      "Charsadda",
      "Mansehra",
    ],
  },
  {
    province: "Balochistan",
    cities: [
      "Quetta",
      "Gwadar",
      "Turbat",
      "Khuzdar",
      "Chaman",
      "Sibi",
      "Zhob",
      "Hub",
      "Dera Murad Jamali",
      "Loralai",
    ],
  },
  {
    province: "Islamabad Capital Territory",
    cities: ["Islamabad"],
  },
  {
    province: "Azad Kashmir",
    cities: [
      "Muzaffarabad",
      "Mirpur",
      "Kotli",
      "Bhimber",
      "Rawalakot",
      "Bagh",
      "Haveli",
      "Neelum",
      "Sudhanoti",
      "Hattian Bala",
    ],
  },
  {
    province: "Gilgit-Baltistan",
    cities: [
      "Gilgit",
      "Skardu",
      "Hunza",
      "Chilas",
      "Ghanche",
      "Ghizer",
      "Astore",
      "Khaplu",
      "Aliabad",
      "Shigar",
    ],
  },
]
