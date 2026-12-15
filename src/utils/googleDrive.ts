export interface DriveUploadResult {
  id: string;
  name: string;
  webViewLink?: string;
  size?: string;
}

export async function uploadFileToGoogleDrive(
  accessToken: string,
  fileBuffer: ArrayBuffer,
  fileName: string,
  mimeType: string,
): Promise<DriveUploadResult> {
  const metadata = {
    name: fileName,
    mimeType,
    description:
      'Entrega RF-CoPilot (Sergio Rago · Laboratorio de Comunicaciones y Telemetría de CITEDEF)',
  };

  const boundary = '-------rf_copilot_drive_boundary_314159';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadataPart =
    `${delimiter}` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}`;

  const mediaHeader =
    `${delimiter}` +
    `Content-Type: ${mimeType}\r\n` +
    'Content-Transfer-Encoding: binary\r\n\r\n';

  const encoder = new TextEncoder();
  const part1 = encoder.encode(metadataPart + mediaHeader);
  const part2 = new Uint8Array(fileBuffer);
  const part3 = encoder.encode(closeDelimiter);

  const multipartBody = new Uint8Array(part1.length + part2.length + part3.length);
  multipartBody.set(part1, 0);
  multipartBody.set(part2, part1.length);
  multipartBody.set(part3, part1.length + part2.length);

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary="${boundary}"`,
      },
      body: multipartBody,
    },
  );

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 401) {
      throw new Error('Tu sesión de Google expiró. Volvé a iniciar sesión para subir el archivo.');
    }
    throw new Error(`Error al subir a Google Drive (${response.status}): ${errText}`);
  }

  return (await response.json()) as DriveUploadResult;
}

export async function uploadPdfToGoogleDrive(
  accessToken: string,
  pdfBuffer: ArrayBuffer,
  fileName: string,
): Promise<DriveUploadResult> {
  return uploadFileToGoogleDrive(accessToken, pdfBuffer, fileName, 'application/pdf');
}
