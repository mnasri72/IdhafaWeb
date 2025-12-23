import sharp from 'sharp';

/**
 * Resize a base64 image to a standard size for trainer profiles
 * @param {string} base64String - Base64 encoded image string (with or without data URI)
 * @param {number} width - Target width (default 400px)
 * @param {number} height - Target height (default 400px)
 * @returns {Promise<string>} - Resized base64 image string
 */
export async function resizeBase64Image(base64String, width = 400, height = 400) {
  try {
    console.log('🖼️ Starting image resize...');
    
    // Validate input
    if (!base64String || typeof base64String !== 'string') {
      throw new Error('Invalid base64 string provided');
    }

    // Remove data URI prefix if present (e.g., "data:image/jpeg;base64,")
    let imageData = base64String;
    if (base64String.includes(',')) {
      imageData = base64String.split(',')[1];
    }

    // Validate base64 data
    if (!imageData || imageData.length === 0) {
      throw new Error('Empty image data after parsing');
    }

    console.log('📊 Image data length:', imageData.length);

    // Convert base64 to buffer
    const buffer = Buffer.from(imageData, 'base64');
    console.log('📦 Buffer created, size:', buffer.length, 'bytes');

    // Check if sharp is available
    if (!sharp) {
      throw new Error('Sharp module not available');
    }

    // Resize using sharp
    console.log(`🔧 Resizing to ${width}x${height}...`);
    const resizedBuffer = await sharp(buffer)
      .resize(width, height, {
        fit: 'cover',        // Maintains aspect ratio, crops if needed
        position: 'center'   // Crops from center
      })
      .jpeg({ quality: 85 }) // Convert to JPEG with good quality
      .toBuffer();

    console.log('✅ Resize complete, new size:', resizedBuffer.length, 'bytes');

    // Convert back to base64
    const resizedBase64 = resizedBuffer.toString('base64');
    
    // Return with data URI for immediate use in img src
    return `data:image/jpeg;base64,${resizedBase64}`;
  } catch (error) {
    console.error('❌ Error resizing image:', error.message);
    console.error('Stack:', error.stack);
    throw new Error(`Failed to resize image: ${error.message}`);
  }
}

/**
 * Resize multiple images in parallel
 * @param {string[]} base64Images - Array of base64 image strings
 * @param {number} width - Target width
 * @param {number} height - Target height
 * @returns {Promise<string[]>} - Array of resized base64 images
 */
export async function resizeMultipleImages(base64Images, width = 400, height = 400) {
  try {
    const resizedImages = await Promise.all(
      base64Images.map(img => resizeBase64Image(img, width, height))
    );
    return resizedImages;
  } catch (error) {
    console.error('Error resizing multiple images:', error);
    throw error;
  }
}
