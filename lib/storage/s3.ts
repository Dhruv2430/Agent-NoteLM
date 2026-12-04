import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";

export const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_WORKSPACE_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_COVER_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export const ALLOWED_WORKSPACE_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

const globalForS3 = globalThis as unknown as {
  cloudhikeS3Client: S3Client | undefined;
};

function getS3Config() {
  const endpoint = process.env.S3_ENDPOINT?.trim();
  const region = process.env.S3_REGION?.trim() || "us-east-1";
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();

  if (!bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("CloudHike S3 storage environment variables are missing.");
  }

  return { endpoint, region, bucket, accessKeyId, secretAccessKey };
}

function getS3Client(): S3Client {
  if (globalForS3.cloudhikeS3Client) {
    return globalForS3.cloudhikeS3Client;
  }

  const { endpoint, region, accessKeyId, secretAccessKey } = getS3Config();
  const client = new S3Client({
    region,
    ...(endpoint ? { endpoint } : {}),
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  if (process.env.NODE_ENV !== "production") {
    globalForS3.cloudhikeS3Client = client;
  }

  return client;
}

export function buildCoverUrl(key: string): string {
  return `/api/storage/covers?key=${encodeURIComponent(key)}`;
}

export async function uploadNotebookCoverToStorage(params: {
  userId: string;
  bytes: Uint8Array;
  contentType: string;
}): Promise<{ key: string; url: string }> {
  const ext = ALLOWED_COVER_MIME_TO_EXT[params.contentType];
  if (!ext) {
    throw new Error(
      "Unsupported image format. Please use JPG, PNG, WebP, AVIF, or GIF."
    );
  }

  const { bucket } = getS3Config();
  const s3 = getS3Client();
  const key = `covers/${params.userId}/${crypto.randomUUID()}.${ext}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: params.bytes,
      ContentType: params.contentType,
      CacheControl: "private, max-age=31536000, immutable",
    })
  );

  return {
    key,
    url: buildCoverUrl(key),
  };
}

export async function getNotebookCoverFromStorage(key: string): Promise<{
  bytes: Uint8Array;
  contentType: string;
} | null> {
  const { bucket } = getS3Config();
  const s3 = getS3Client();

  try {
    const result = await s3.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    if (!result.Body) {
      return null;
    }

    const bytes = await result.Body.transformToByteArray();
    return {
      bytes,
      contentType: result.ContentType || "application/octet-stream",
    };
  } catch (error) {
    const err = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (err.name === "NoSuchKey" || err.$metadata?.httpStatusCode === 404) {
      return null;
    }
    throw error;
  }
}

export async function deleteNotebookCoverFromStorage(
  key: string
): Promise<void> {
  const { bucket } = getS3Config();
  const s3 = getS3Client();
  await s3.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export function buildWorkspaceAssetUrl(
  key: string,
  options?: { download?: boolean; filename?: string }
): string {
  const params = new URLSearchParams({ key });
  if (options?.download) {
    params.set("download", "1");
  }
  if (options?.filename) {
    params.set("filename", options.filename);
  }
  return `/api/storage/uploads?${params.toString()}`;
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return cleaned || "file";
}

export function buildWorkspaceUploadKey(params: {
  userId: string;
  notebookId: string;
  fileName: string;
}): string {
  const safeName = sanitizeFileName(params.fileName);
  const safeNotebookId = sanitizeFileName(params.notebookId);
  return `uploads/${params.userId}/${safeNotebookId}/${crypto.randomUUID()}-${safeName}`;
}

export async function createPresignedWorkspaceUpload(params: {
  userId: string;
  notebookId: string;
  fileName: string;
  contentType: string;
}): Promise<{
  key: string;
  uploadUrl: string;
  fileUrl: string;
}> {
  const { bucket } = getS3Config();
  const s3 = getS3Client();
  const key = buildWorkspaceUploadKey({
    userId: params.userId,
    notebookId: params.notebookId,
    fileName: params.fileName,
  });

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: params.contentType || "application/octet-stream",
    CacheControl: "private, max-age=31536000, immutable",
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
  return {
    key,
    uploadUrl,
    fileUrl: buildWorkspaceAssetUrl(key),
  };
}

export async function uploadWorkspaceAssetToStorage(params: {
  key: string;
  bytes: Uint8Array;
  contentType: string;
}): Promise<{ key: string; fileUrl: string }> {
  const { bucket } = getS3Config();
  const s3 = getS3Client();

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.bytes,
      ContentType: params.contentType || "application/octet-stream",
      CacheControl: "private, max-age=31536000, immutable",
    })
  );

  return {
    key: params.key,
    fileUrl: buildWorkspaceAssetUrl(params.key),
  };
}

export async function getWorkspaceAssetFromStorage(key: string): Promise<{
  bytes: Uint8Array;
  contentType: string;
} | null> {
  return getNotebookCoverFromStorage(key);
}
