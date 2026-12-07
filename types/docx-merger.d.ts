declare module "docx-merger" {
  export default class DocxMerger {
    constructor(options: { pageBreak?: boolean }, files: Array<Buffer | Uint8Array | string>);
    save(type: "nodebuffer", callback: (data: Buffer) => void): void;
  }
}
