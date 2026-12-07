// Error dengan status HTTP. Pesannya aman dikirim ke client.
// details (opsional) adalah data tambahan yang juga aman dikirim, misalnya { ticket: {...} }.
class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

module.exports = HttpError;
