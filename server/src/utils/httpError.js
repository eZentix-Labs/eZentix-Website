/* An error with a status the client may see; errorHandler prints it. */
export default function httpError(status, message) {
  return Object.assign(new Error(message), { status })
}
