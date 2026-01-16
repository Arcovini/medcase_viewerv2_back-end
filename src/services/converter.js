import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';

/**
 * Convert an STL file to GLB format
 * @param {string} stlPath - Path to the input STL file
 * @param {string} glbPath - Path for the output GLB file
 */
export async function convertSTLtoGLB(stlPath, glbPath) {
  return new Promise((resolve, reject) => {
    try {
      // Read STL file
      const stlBuffer = fs.readFileSync(stlPath);
      const arrayBuffer = stlBuffer.buffer.slice(
        stlBuffer.byteOffset,
        stlBuffer.byteOffset + stlBuffer.byteLength
      );
      
      // Parse STL
      const loader = new STLLoader();
      const geometry = loader.parse(arrayBuffer);
      
      // Create mesh with a default material
      const material = new THREE.MeshStandardMaterial({
        color: 0x808080,
        metalness: 0.3,
        roughness: 0.7
      });
      const mesh = new THREE.Mesh(geometry, material);
      
      // Center the geometry
      geometry.computeBoundingBox();
      const center = new THREE.Vector3();
      geometry.boundingBox.getCenter(center);
      geometry.translate(-center.x, -center.y, -center.z);
      
      // Compute normals if not present
      geometry.computeVertexNormals();
      
      // Create a scene and add the mesh
      const scene = new THREE.Scene();
      scene.add(mesh);
      
      // Export to GLB
      const exporter = new GLTFExporter();
      exporter.parse(
        scene,
        (result) => {
          // result is an ArrayBuffer for binary (GLB)
          const buffer = Buffer.from(result);
          fs.writeFileSync(glbPath, buffer);
          resolve(glbPath);
        },
        (error) => {
          reject(error);
        },
        { binary: true } // GLB format
      );
      
    } catch (error) {
      reject(error);
    }
  });
}
