const  ImageKit = require("@imagekit/nodejs")

const client = new ImageKit({
    privateKey:process.env.IMAGE_KIT_KEY   
})

async function uploadFile(file) {
    const result = await client.files.upload({
    file,
    fileName:"category_" + Date.now(),
    folder:"/category_folder/category_image"
}) 

return result
}

async function deleteFile(fileId) {
    return await client.files.delete(fileId);
}

module.exports =  {uploadFile, deleteFile} 
