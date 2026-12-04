import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import crypto from "crypto";

export const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_COVER_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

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
