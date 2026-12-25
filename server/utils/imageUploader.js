const cloudinary = require("cloudinary").v2;

exports.isImage = (file) => Boolean(file?.tempFilePath && ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype));

exports.uploadImageToCloudinary = async (file, folder, height, quality) => {
    const options = { folder };
    
    if (height) {
        options.height = height;
    }
    if (quality) {
        options.quality = quality;
    }

    // Correct spelling for resource_type
    options.resource_type = "auto";

    return await cloudinary.uploader.upload(file.tempFilePath, options);
};
