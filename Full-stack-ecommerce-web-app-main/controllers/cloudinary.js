const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary');

const hasCloudinary =
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET;

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

exports.upload = async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) return res.status(400).json({ error: 'No image data provided' });

    if (hasCloudinary) {
      const result = await cloudinary.uploader.upload(image, {
        public_id: `${Date.now()}`,
        resource_type: 'auto',
      });
      return res.json({
        public_id: result.public_id,
        url: result.secure_url,
      });
    }

    // Local persistent upload fallback
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const matches = image.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    const ext = matches ? (matches[1] === 'jpeg' ? 'jpg' : matches[1]) : 'jpg';
    const base64Data = matches ? matches[2] : image;
    const publicId = `vsp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const filename = `${publicId}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), Buffer.from(base64Data, 'base64'));

    const host = req.get('host');
    const protocol = req.protocol;
    return res.json({
      public_id: publicId,
      url: `${protocol}://${host}/uploads/${filename}`,
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Image upload failed' });
  }
};

exports.remove = (req, res) => {
  const imageId = req.body.public_id;
  if (!imageId) return res.status(400).json({ success: false });

  if (hasCloudinary && !String(imageId).startsWith('vsp_')) {
    cloudinary.uploader.destroy(imageId, (err) => {
      if (err) return res.json({ success: false, err });
      return res.send('ok');
    });
    return;
  }

  try {
    if (fs.existsSync(UPLOADS_DIR)) {
      const files = fs.readdirSync(UPLOADS_DIR);
      for (const file of files) {
        if (file.startsWith(imageId)) {
          fs.unlinkSync(path.join(UPLOADS_DIR, file));
        }
      }
    }
    res.send('ok');
  } catch (err) {
    res.json({ success: false, err: err.message });
  }
};
