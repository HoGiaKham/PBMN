import { InternalServerErrorException, Logger } from "@nestjs/common";

const logger = new Logger("FacebookAPI");

export function handleFacebookApiError(error: any): never {
  const fbError = error?.response?.data?.error;

  logger.debug(fbError);

  logger.debug({
    url: error?.config?.url,
    data: error?.config?.data,
  });

  if (fbError) {
    logger.error("Facebook API Error", {
      message: fbError.message,
      type: fbError.type,
      code: fbError.code,
      fbtrace_id: fbError.fbtrace_id,
      ...fbError,
    });

    throw new InternalServerErrorException(fbError.message);
  }

  // Trường hợp không đúng format FB
  logger.error("Unknown error calling Facebook API", {
    originalMessage: error?.message,
    stack: error?.stack,
  });

  throw new InternalServerErrorException("Unexpected error from Facebook API");
}
