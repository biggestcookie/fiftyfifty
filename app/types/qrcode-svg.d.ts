declare module "qrcode-svg" {
  interface QrCodeOptions {
    content: string;
    width?: number;
    height?: number;
    padding?: number;
    ecl?: "L" | "M" | "H" | "Q";
    join?: boolean;
    container?: string;
    [key: string]: unknown;
  }

  export default class QRCode {
    constructor(options: QrCodeOptions);
    svg(): string;
  }
}
