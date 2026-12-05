type Shape = {
  d1: {
    databaseId: string;
  };
};

export const PROD = {
  d1: {
    databaseId: "15748017-444e-41d1-99fd-d334bc921ba3",
  },
} as const satisfies Shape;
