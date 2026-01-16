# STL Upload Backend

Backend API for converting STL files to GLB and uploading to Sketchfab.

## Features

- 📁 Upload STL files
- 🔄 Convert STL → GLB format
- ☁️ Upload to Sketchfab automatically
- 🧹 Automatic cleanup of temporary files

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
# Copy the example file
cp .env.example .env

# Edit .env and add your Sketchfab API token
# Get your token at: https://sketchfab.com/settings/password
```

### 3. Run the server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server will run on `http://localhost:4000`

## API Endpoints

### Health Check

```
GET /health
```

Returns server status.

### Upload STL and publish to Sketchfab

```
POST /api/upload/stl
Content-Type: multipart/form-data

Form fields:
- file: STL file (required)
- name: Model name (optional)
- description: Model description (optional)
- tags: Space-separated tags (optional)
- isPublished: "true" or "false" (optional, default: false)
```

**Response:**
```json
{
  "success": true,
  "message": "File uploaded successfully",
  "sketchfab": {
    "uid": "abc123...",
    "viewerUrl": "https://sketchfab.com/3d-models/abc123...",
    "embedUrl": "https://sketchfab.com/models/abc123.../embed"
  }
}
```

### Convert STL to GLB only (no Sketchfab)

```
POST /api/upload/convert-only
Content-Type: multipart/form-data

Form fields:
- file: STL file (required)
```

Returns the converted GLB file as download.

## Example Usage (Frontend)

```javascript
const uploadToBackend = async (stlFile) => {
  const formData = new FormData();
  formData.append('file', stlFile);
  formData.append('name', 'My 3D Model');
  formData.append('description', 'Created with my app');

  const response = await fetch('http://localhost:4000/api/upload/stl', {
    method: 'POST',
    body: formData
  });

  const result = await response.json();
  console.log('Sketchfab URL:', result.sketchfab.viewerUrl);
};
```

## Project Structure

```
backend/
├── src/
│   ├── index.js           # Main server
│   ├── routes/
│   │   └── upload.js      # Upload endpoints
│   └── services/
│       ├── converter.js   # STL → GLB conversion
│       └── sketchfab.js   # Sketchfab API
├── uploads/               # Temporary file storage
├── .env                   # Environment variables (create from .env.example)
├── .env.example           # Environment template
├── package.json
└── README.md
```

## Troubleshooting

### "SKETCHFAB_API_TOKEN is not set"
Make sure you created `.env` file with your token.

### "Only STL files are allowed"
The API only accepts `.stl` files. Check your file extension.

### Conversion takes too long
Large STL files may take time. The server has no timeout limit.
