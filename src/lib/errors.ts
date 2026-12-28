export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const forbidden = () => new HttpError(403, "شما اجازه انجام این عملیات را ندارید");
export const notFound = () => new HttpError(404, "مورد درخواستی پیدا نشد");
export const conflict = (m = "این مورد همزمان تغییر کرده است؛ صفحه را تازه کنید") => new HttpError(409, m);
