// Stub de tipos para JSZip.
// Este archivo puede eliminarse una vez que se ejecute: cd frontend && npm install jszip
// Los tipos oficiales vendrán automáticamente con el paquete (jszip incluye sus propios tipos).

declare module 'jszip' {
  interface JSZipObject {
    name: string
  }

  interface JSZipGeneratorOptions {
    type: 'blob' | 'base64' | 'binarystring' | 'array' | 'uint8array' | 'arraybuffer' | 'nodebuffer'
    compression?: 'STORE' | 'DEFLATE'
  }

  class JSZip {
    file(name: string, data: Blob | string | ArrayBuffer | Uint8Array): this
    generateAsync(options: JSZipGeneratorOptions): Promise<Blob>
    folder(name: string): JSZip
  }

  export default JSZip
}
