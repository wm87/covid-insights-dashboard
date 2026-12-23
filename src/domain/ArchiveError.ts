export type ArchiveErrorKind = "network" | "http" | "format";

/** A failure while loading the archive. The message is German and safe to show to users. */
export class ArchiveError extends Error {
  override readonly name = "ArchiveError";
  readonly kind: ArchiveErrorKind;

  constructor(kind: ArchiveErrorKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.kind = kind;
  }
}
