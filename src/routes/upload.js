import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { convertSTLtoGLB } from '../services/converter.js';
import { uploadToSketchfab } from '../services/sketchfab.js';

const router = express.Router();

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.stl') {
      return cb(new Error('Only STL files are allowed'));
    }
    cb(null, true);
  }
});

// POST /api/upload/stl - Upload STL, convert to GLB, upload to Sketchfab
router.post('/stl', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log(`📁 Received file: ${req.file.originalname}`);
    
    const stlPath = req.file.path;
    const glbPath = stlPath.replace('.stl', '.glb');
    
    // Step 1: Convert STL to GLB
    console.log('🔄 Converting STL to GLB...');
    await convertSTLtoGLB(stlPath, glbPath);
    console.log('✅ Conversion complete');
    
    // Step 2: Upload to Sketchfab
    console.log('☁️ Uploading to Sketchfab...');
    const modelName = req.body.name || req.file.originalname.replace('.stl', '');
    const description = req.body.description || 'Uploaded via API';
    
    const sketchfabResult = await uploadToSketchfab(glbPath, {
      name: modelName,
      description: description,
      tags: req.body.tags || '3d-model stl-converted',
      isPublished: req.body.isPublished === 'true',
      isInspectable: true
    });
    console.log('✅ Uploaded to Sketchfab');
    
    // Cleanup: remove temporary files
    fs.unlinkSync(stlPath);
    fs.unlinkSync(glbPath);
    console.log('🧹 Cleaned up temporary files');
    
    res.json({
      success: true,
      message: 'File uploaded successfully',
      sketchfab: {
        uid: sketchfabResult.uid,
        viewerUrl: `https://sketchfab.com/3d-models/${sketchfabResult.uid}`,
        embedUrl: `https://sketchfab.com/models/${sketchfabResult.uid}/embed`
      }
    });
    
  } catch (error) {
    console.error('❌ Upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed', 
      message: error.message 
    });
  }
});

// POST /api/upload/convert-only - Just convert STL to GLB (no Sketchfab)
router.post('/convert-only', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log(`📁 Received file: ${req.file.originalname}`);
    
    const stlPath = req.file.path;
    const glbPath = stlPath.replace('.stl', '.glb');
    
    // Convert STL to GLB
    console.log('🔄 Converting STL to GLB...');
    await convertSTLtoGLB(stlPath, glbPath);
    console.log('✅ Conversion complete');
    
    // Send GLB file back
    res.download(glbPath, req.file.originalname.replace('.stl', '.glb'), (err) => {
      // Cleanup after sending
      fs.unlinkSync(stlPath);
      fs.unlinkSync(glbPath);
      if (err) {
        console.error('Download error:', err);
      }
    });
    
  } catch (error) {
    console.error('❌ Conversion error:', error);
    res.status(500).json({ 
      error: 'Conversion failed', 
      message: error.message 
    });
  }
});

export default router;
