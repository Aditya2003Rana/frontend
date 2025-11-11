"use client"
import React, { useState, useRef } from 'react'

const Resize = () => {
  const [originalImage, setOriginalImage] = useState(null)
  const [resizedImage, setResizedImage] = useState(null)
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [loading, setLoading] = useState(false)
  const [aspectRatio, setAspectRatio] = useState(true)
  const [saving, setSaving] = useState(false)
  const [imageName, setImageName] = useState('')
  const inputRef = useRef(null)

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          setWidth(img.width)
          setHeight(img.height)
          setOriginalImage(img.src)
        }
        img.src = e.target.result
      }
      reader.readAsDataURL(file)
    }
  }

  const handleWidthChange = (e) => {
    const newWidth = e.target.value
    setWidth(newWidth)
    if (aspectRatio && originalImage) {
      const img = new Image()
      img.src = originalImage
      const ratio = img.height / img.width
      setHeight(Math.round(newWidth * ratio))
    }
  }

  const handleHeightChange = (e) => {
    const newHeight = e.target.value
    setHeight(newHeight)
    if (aspectRatio && originalImage) {
      const img = new Image()
      img.src = originalImage
      const ratio = img.width / img.height
      setWidth(Math.round(newHeight * ratio))
    }
  }

  const resizeImage = async () => {
    if (!originalImage) return

    setLoading(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')

      const img = new Image()
      img.src = originalImage

      ctx.drawImage(img, 0, 0, width, height)
      const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.9)
      setResizedImage(resizedDataUrl)
    } catch (error) {
      console.error('Error resizing image:', error)
      alert('Failed to resize image')
    } finally {
      setLoading(false)
    }
  }

  const downloadImage = () => {
    if (!resizedImage) return
    const link = document.createElement('a')
    link.download = 'resized-image.jpg'
    link.href = resizedImage
    link.click()
  }

  const saveToDatabase = async () => {
    if (!resizedImage) return

    setSaving(true)
    try {
      // Convert base64 to blob
      const response = await fetch(resizedImage)
      const blob = await response.blob()

      // Create form data
      const formData = new FormData()
      formData.append('file', blob)
      formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET)

      // Upload to Cloudinary
      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      )

      const cloudinaryData = await uploadResponse.json()

      if (cloudinaryData.secure_url) {
        // Save to database
        const imageData = {
          originalName: imageName || 'Untitled',
          compressedUrl: cloudinaryData.secure_url,
          originalSize: originalImage.length,
          compressedSize: resizedImage.length,
          quality: 0.9,
          width: width,
          height: height
        }

        const saveResponse = await fetch('http://localhost:5000/api/images/add', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(imageData)
        })

        if (!saveResponse.ok) {
          throw new Error('Failed to save to database')
        }

        alert('Image saved successfully!')
      }
    } catch (error) {
      console.error('Save failed:', error)
      alert('Failed to save image: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  // Add drag and drop handling
  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      handleImageUpload({ target: { files: [file] } })
    }
    
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-gray-800 mb-3">Image Resizer</h2>
        <p className="text-gray-600">Transform your images to any dimension while maintaining quality</p>
      </div>

      {/* Drag and drop area */}
      <div 
        className="mb-8 border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
          id="fileInput"
        />
        <label 
          htmlFor="fileInput"
          className="cursor-pointer"
        >
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-gray-700 font-medium">Drag and drop your image here, or click to select</p>
              <p className="text-sm text-gray-500 mt-1">Supports: JPG, PNG, WebP</p>
            </div>
          </div>
        </label>
      </div>

      {/* Controls section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-8">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Dimensions</h3>
              <div className="flex items-center space-x-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Width (px)</label>
                  <input
                    type="number"
                    value={width}
                    onChange={handleWidthChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Height (px)</label>
                  <input
                    type="number"
                    value={height}
                    onChange={handleHeightChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="aspectRatio"
                checked={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="aspectRatio" className="text-sm text-gray-700">
                Maintain aspect ratio
              </label>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Image Name
              </label>
              <input
                type="text"
                value={imageName}
                onChange={(e) => setImageName(e.target.value)}
                placeholder="Enter image name"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={resizeImage}
              disabled={!originalImage || loading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Resizing...
                </span>
              ) : 'Resize Image'}
            </button>
            <button
              onClick={downloadImage}
              disabled={!resizedImage}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Download
            </button>
            <button
              onClick={saveToDatabase}
              disabled={!resizedImage || saving}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </span>
              ) : 'Save to Database'}
            </button>
          </div>
        </div>
      </div>

      {/* Image preview section */}
      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-gray-800">Original</h4>
          <div className="aspect-video bg-gray-50 rounded-lg overflow-hidden border border-gray-200">
            {originalImage ? (
              <img 
                src={originalImage} 
                alt="original" 
                className="w-full h-full object-contain" 
              />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">
                No image selected
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-gray-800">Resized</h4>
          <div className="aspect-video bg-gray-50 rounded-lg overflow-hidden border border-gray-200">
            {resizedImage ? (
              <img 
                src={resizedImage} 
                alt="resized" 
                className="w-full h-full object-contain" 
              />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">
                No resized image yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Resize