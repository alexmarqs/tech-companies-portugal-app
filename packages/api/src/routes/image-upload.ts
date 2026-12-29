import { bodyLimit } from "hono/body-limit";
import { errorBody } from "../lib/api-error";

/**
 * Stops an oversized image upload before it is read into memory. Above the
 * 2 MB the use case allows, to leave room for the multipart envelope; the
 * use case still checks the image itself.
 */
export const imageBodyLimit = bodyLimit({
  maxSize: 3 * 1024 * 1024,
  onError: (c) =>
    c.json(
      errorBody({
        code: "validation_error",
        message: "The image is too large. Use an image up to 2 MB.",
      }),
      413,
    ),
});
