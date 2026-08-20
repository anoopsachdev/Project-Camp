import { User } from "../models/user.models.js";
import { asyncHandler } from "../utils/async-handler.js";
import { ApiError } from "../utils/api-error.js";
import { PRIVATE_USER_FIELDS_SELECT } from "../utils/constants.js";
import { findProjectMember } from "../utils/resource-helpers.js";
import jwt from "jsonwebtoken";

export const verifyJWT = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    req.header("Authorization")?.replace("Bearer ", "");
  if (!token) {
    throw new ApiError(401, "Unauthorized request");
  }

  try {
    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const user = await User.findById(decodedToken?._id).select(
      PRIVATE_USER_FIELDS_SELECT,
    );
    // in your decoded token, you have your _id, email and username. because your acccess token was encoded/signed by jwt using user details with a secret.
    if (!user) {
      throw new ApiError(401, "Invalid access token");
    }
    req.user = user;
    next();
  } catch (error) {
    throw new ApiError(401, "Invalid access token");
  }
});

export const validateProjectPermission = (roles = []) => {
  return asyncHandler(async (req, res, next) => {
    const { projectId } = req.params;
    const userId = req.user._id;

    const projectMember = await findProjectMember(projectId, userId);

    if (!projectMember) {
      throw new ApiError(
        403,
        "You do not have permission to access this project",
      );
    }

    if (roles.length > 0 && !roles.includes(projectMember.role)) {
      throw new ApiError(
        403,
        "You do not have permission to perform this action",
      );
    }

    req.projectMember = projectMember;
    next();
  });
};
