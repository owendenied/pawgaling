/** Fixed ids so mock records can point at each other across files. */
export const MOCK_IDS = {
  pets: {
    bantay: "29796ee1-c4ff-44dd-901a-e78f7420ad09",
    mingming: "4095830b-5d60-4775-a957-1eadf5a2a9b0",
  },
  checks: {
    bantayLimp: "75e841ba-c5e9-4ce2-b985-8471b37451e6",
    bantayChocolate: "b2085402-9ff8-43e6-a9a3-2e7d5170b63c",
    mingmingSneeze: "13df1dfd-488c-4556-bfcf-60620068c8dc",
  },
  media: {
    limpVideo: "83c1db6d-eb46-4bec-b203-a48453c352ec",
    limpVoiceNote: "0ef73647-9e1c-4e05-ad34-fa3f4460617e",
    sneezeVideo: "a9ce9630-4542-44dc-91d5-5d0614b010de",
    checkInVideo: "acfc511f-c3a4-4355-a19b-ecca8bd23e78",
  },
  redFlagRules: {
    breathing: "5b0f2c1e-7d4a-4f3e-9c61-2a8e0d9b4c17",
    collapse: "c3e9a7d2-1f5b-4e8a-b0c4-6d2f9a1e7b38",
    poisoning: "92238fc2-32c2-490c-a0ef-9510f4faf89f",
  },
  plans: {
    bantayLimp: "87129b57-2053-4855-b4d2-cfe737883ba6",
  },
  checkIns: {
    first: "aa1a9ad8-58f0-40f0-96e4-c59412ce2417",
    second: "cafc2778-4117-422a-b63e-16c759a6250a",
  },
  medications: {
    bantay: "9538c5eb-f575-426d-a736-b6f9ffc4186c",
  },
  doseLogs: {
    first: "df46b005-b231-4af7-aa84-c8bffe55dc3c",
  },
  records: {
    bantayFiveInOne: "4e12a5d5-804a-4208-ae2c-7c6233e1e60c",
    bantayRabies: "dbc47814-aa5f-4099-a186-3255d9a3ec9f",
    bantayDeworming: "567089e8-aadf-4c20-8bba-8c0f48f72d80",
    mingmingFvrcp: "eb2660f6-eef8-4234-87ad-2a933574e8b4",
    mingmingRabies: "64c7c62f-e4ec-4d55-aa5d-a07609a18d4b",
    mingmingWellness: "0c387b23-3d05-4c90-a832-b77d959753f6",
  },
  reminders: {
    mingmingRabies: "78e5fb79-acb6-45e1-9a83-7ec3a8fe63ef",
    mingmingWellness: "375298be-af2e-40bd-963a-e65cdd1a1867",
    bantayCheckIn: "07cd1c15-de94-4f5b-9461-b5f7bd40b2c4",
    bantayMedicine: "4b44a033-c25b-48f2-a07d-2dd0157d8944",
    bantayDeworming: "8746fb3d-5a1c-4f58-89ba-6350b69b109a",
  },
} as const;
