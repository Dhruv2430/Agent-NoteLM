export interface UploadedWorkspaceAsset {
  key: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

function xhrPutFile(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", contentType);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`S3 direct upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("CORS_OR_NETWORK_ERROR"));
    };

    xhr.send(file);
  });
}

function xhrPostMultipartFallback(
  file: File,
  notebookId: string,
  kind: "image" | "file",
  key: string,
  onProgress: (percent: number) => void
): Promise<{ key: string; fileUrl: string }> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("notebookId", notebookId);
    formData.append("kind", kind);
    formData.append("key", key);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/storage/uploads", true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            key: string;
            fileUrl: string;
          };
          onProgress(100);
          resolve(parsed);
        } catch {
          reject(new Error("Invalid upload response."));
        }
      } else {
        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: string };
          reject(new Error(parsed.error || "Upload failed."));
        } catch {
          reject(new Error("Upload failed."));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading file."));
    };

    xhr.send(formData);
  });
}

export async function uploadWorkspaceAsset(params: {
  file: File;
  notebookId: string;
  kind: "image" | "file";
  isDemo?: boolean;
  onProgress: (percent: number) => void;
}): Promise<UploadedWorkspaceAsset> {
  const { file, notebookId, kind, isDemo, onProgress } = params;
  const contentType = file.type || "application/octet-stream";

  // Demo mode runs without an authenticated user session; use local object URLs
  if (isDemo || notebookId === "demo") {
    onProgress(50);
    const localUrl = URL.createObjectURL(file);
    onProgress(100);
    return {
      key: `demo/${file.name}`,
      fileUrl: localUrl,
      fileName: file.name,
      fileSize: file.size,
      mimeType: contentType,
    };
  }

  onProgress(5);

  const presignRes = await fetch("/api/storage/uploads/presign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      notebookId,
      fileName: file.name,
      contentType,
      fileSize: file.size,
      kind,
    }),
  });

  if (!presignRes.ok) {
    const err = (await presignRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Unable to prepare file upload.");
  }

  const presign = (await presignRes.json()) as {
    key: string;
    uploadUrl: string;
    fileUrl: string;
    contentType: string;
  };

  try {
    await xhrPutFile(presign.uploadUrl, file, presign.contentType, onProgress);
    return {
      key: presign.key,
      fileUrl: presign.fileUrl,
      fileName: file.name,
      fileSize: file.size,
      mimeType: contentType,
    };
  } catch (err) {
    // If direct browser PUT to S3 fails due to bucket CORS, seamlessly relay via server endpoint
    if (err instanceof Error && err.message === "CORS_OR_NETWORK_ERROR") {
      const uploaded = await xhrPostMultipartFallback(
        file,
        notebookId,
        kind,
        presign.key,
        onProgress
      );
      return {
        key: uploaded.key,
        fileUrl: uploaded.fileUrl,
        fileName: file.name,
        fileSize: file.size,
        mimeType: contentType,
      };
    }
    throw err;
  }
}

export function readImageNaturalDimensions(
  src: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 400,
        height: img.naturalHeight || 300,
      });
    };
    img.onerror = () => {
      resolve({ width: 400, height: 300 });
    };
    img.src = src;
  });
}
