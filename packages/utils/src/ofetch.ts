import { createFetch } from "ofetch";

export const ofetch = createFetch().create({
  retryStatusCodes: [408, 409, 425, 429, 500, 502, 503, 504],
  retry: 2,
  retryDelay: 1000,
  timeout: 10_000,
  onResponseError({ request, response, options }) {
    if (options.retry) {
      console.warn(`Request ${request} with error ${response.status} remaining retry attempts: ${options.retry}`);
    }
  },
  onRequestError({ request, error }) {
    console.error(`Request ${request} fail: ${error.cause} ${error}`);
  },
  onResponse({ request, response }) {
    if (response.redirected) {
      console.debug(`Redirecting to ${response.url} for ${request}`);
    }
  },
});
