import { uploadToCloudinary } from "../config/cloudinary.js";
import { ApiError } from "./api-error.js";
import { ATTACHMENTS_FOLDER } from "./constants.js";

export const uploadAttachment = async (file, logPrefix) => {
  console.log(
    `[${logPrefix}] Processing: ${file.originalname} (${file.size} bytes)`,
  );

  try {
    const result = await uploadToCloudinary(
      file.buffer,
      file.originalname,
      ATTACHMENTS_FOLDER,
    );
    console.log(
      `[${logPrefix}] Cloudinary upload success: ${result.secure_url}`,
    );

    return {
      url: result.secure_url,
      publicId: result.public_id,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    };
  } catch (error) {
    console.error(`[${logPrefix}] Cloudinary error:`, error);
    throw new ApiError(500, "Failed to upload attachment");
  }
};
