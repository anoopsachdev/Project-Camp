import { PUBLIC_USER_PROJECTION } from "./constants.js";

export const createUserLookupStage = ({ localField, as }) => ({
  $lookup: {
    from: "users",
    localField,
    foreignField: "_id",
    as,
    pipeline: [
      {
        $project: PUBLIC_USER_PROJECTION,
      },
    ],
  },
});

export const createFirstElementStage = (field) => ({
  $addFields: {
    [field]: {
      $arrayElemAt: [`$${field}`, 0],
    },
  },
});
