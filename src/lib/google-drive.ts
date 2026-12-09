import { Readable } from "node:stream";
import { google } from "googleapis";

export interface DriveUploadResult {
  fileId: string;
  webViewLink: string;
}

export async function uploadCvToGoogleDrive(params: {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<DriveUploadResult> {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN;
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  if (!clientId || !clientSecret || !refreshToken || !folderId) {
    throw new Error("Google Drive credentials are not fully configured in .env");
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const drive = google.drive({ version: "v3", auth: oauth2Client });

  const stream = Readable.from(params.buffer);

  const response = await drive.files.create({
    requestBody: {
      name: params.fileName,
      parents: [folderId],
    },
    media: {
      mimeType: params.mimeType,
      body: stream,
    },
    fields: "id, webViewLink",
  });

  const fileId = response.data.id;
  if (!fileId) {
    throw new Error("Google Drive upload succeeded but no file ID was returned");
  }

  const webViewLink =
    response.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

  return { fileId, webViewLink };
}
