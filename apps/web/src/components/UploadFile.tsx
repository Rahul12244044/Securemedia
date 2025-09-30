import React, { useState } from 'react';

export const UploadFile = () => {
  const [file, setFile] = useState<File | null>(null);

  const handleUpload = async () => {
    if (!file) return;

    // Step 1: Get the upload URL from GraphQL
    const query = `
      mutation createUploadUrl($filename: String!, $mime: String!, $size: Int!) {
        createUploadUrl(filename: $filename, mime: $mime, size: $size) {
          assetId
          storagePath
          uploadUrl
          expiresAt
          nonce
        }
      }
    `;

    const variables = {
      filename: file.name,
      mime: file.type,
      size: file.size,
    };

    const response = await fetch('http://localhost:4000/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });

    const result = await response.json();
    const uploadUrl = result.data.createUploadUrl.uploadUrl;

    // Step 2: Upload the file to the signed URL
    await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
    });

    alert('Upload complete!');
  };

  return (
    <div>
      <input
        type="file"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />
      <button onClick={handleUpload}>Upload</button>
    </div>
  );
};
