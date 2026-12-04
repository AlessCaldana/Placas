// Message shown when saving a product fails, from the HTTP status and the
// error code of the API. It names the real cause instead of always blaming
// the database (which made a dropped connection look like a broken site).

const errorMessages: Record<string, string> = {
  reference_in_use: "admin.form.referenceInUse",
  invalid_product: "admin.form.invalidProduct",
  database_not_configured: "admin.form.databaseNotConfigured",
  too_many_images: "admin.form.tooManyImages",
  image_too_large: "admin.form.imageTooLarge",
  invalid_image_type: "admin.form.invalidImageType",
  request_too_large: "admin.form.requestTooLarge",
  category_not_found: "admin.form.categoryNotFound",
  product_not_found: "admin.form.productGone",
  unauthorized: "admin.form.sessionExpired",
};

/** Message key for a failed save (`error` is the API code, when the answer was JSON). */
export function productSaveErrorKey(status: number, error?: string): string {
  if (error && errorMessages[error]) return errorMessages[error];
  if (status === 401) return "admin.form.sessionExpired";
  // The hosting answers 413 by itself (no JSON) when the upload is too big.
  if (status === 413) return "admin.form.requestTooLarge";
  // Gateway errors, maintenance or a deploy in progress: worth trying again later.
  if (status === 502 || status === 503 || status === 504) return "admin.form.serverBusy";
  return "admin.form.saveFailed";
}

/** Message key when the request did not even get an answer (connection dropped). */
export const productSaveNetworkErrorKey = "admin.form.networkError";
