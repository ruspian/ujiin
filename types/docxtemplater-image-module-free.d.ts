declare module "docxtemplater-image-module-free" {
  import type { Module } from "docxtemplater";

  type ImageModuleOptions = {
    centered?: boolean;
    getImage: (tagValue: unknown, tagName?: string) => Buffer;
    getSize: (img: Buffer, tagValue: unknown, tagName?: string) => [number, number];
  };

  export default class ImageModule implements Module {
    constructor(options: ImageModuleOptions);
    name: string;
  }
}
