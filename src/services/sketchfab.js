import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';

const SKETCHFAB_API_URL = 'https://api.sketchfab.com/v3/models';

/**
 * Upload a 3D model file to Sketchfab
 * @param {string} filePath - Path to the 3D model file (GLB, OBJ, etc.)
 * @param {Object} options - Upload options
 * @param {string} options.name - Model name
 * @param {string} options.description - Model description
 * @param {string} options.tags - Space-separated tags
 * @param {boolean} options.isPublished - Publish immediately
 * @param {boolean} options.isInspectable - Allow model inspection
 * @returns {Promise<Object>} - Sketchfab response with model UID
 */
export async function uploadToSketchfab(filePath, options = {}) {
  const apiToken = process.env.SKETCHFAB_API_TOKEN;
  
  if (!apiToken) {
    throw new Error('SKETCHFAB_API_TOKEN is not set in environment variables');
  }
  
  // Create form data
  const formData = new FormData();
  
  // Add the model file
  const fileStream = fs.createReadStream(filePath);
  const fileName = path.basename(filePath);
  formData.append('modelFile', fileStream, fileName);
  
  // Add metadata
  formData.append('name', options.name || fileName.replace(/\.[^/.]+$/, ''));
  formData.append('description', options.description || '');
  formData.append('tags', options.tags || '3d-model');
  formData.append('isPublished', String(options.isPublished || false));
  formData.append('isInspectable', String(options.isInspectable !== false));
  
  // Make the request
  const response = await fetch(SKETCHFAB_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Token ${apiToken}`,
    },
    body: formData
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Sketchfab upload failed: ${response.status}`);
  }
  
  const result = await response.json();
  return result;
}

/**
 * Check the processing status of a model
 * @param {string} uid - Model UID from upload
 * @returns {Promise<Object>} - Processing status
 */
export async function checkProcessingStatus(uid) {
  const apiToken = process.env.SKETCHFAB_API_TOKEN;
  
  if (!apiToken) {
    throw new Error('SKETCHFAB_API_TOKEN is not set');
  }
  
  const response = await fetch(`${SKETCHFAB_API_URL}/${uid}/status`, {
    headers: {
      'Authorization': `Token ${apiToken}`,
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to check status: ${response.status}`);
  }
  
  return response.json();
}
