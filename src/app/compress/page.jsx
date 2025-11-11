"use client"

import React, { useRef, useState } from 'react'

const bytesToKb = (b) => (b / 1024).toFixed(2)

async function compressImage(file, quality = 0.8, maxDimension = 1920) {
  if (!file) throw new Error('No file provided')
  // Read file into an image
  const dataUrl = await new Promise((res, rej) => {
    const fr = new FileReader()
    fr.onerror = () => rej(new Error('Failed reading file'))
    fr.onload = () => res(fr.result)
    fr.readAsDataURL(file)
  })

  const img = await new Promise((res, rej) => {
    const i = new Image()
    i.onerror = () => rej(new Error('Failed to load image'))
    i.onload = () => res(i)
    i.src = dataUrl
  })

  // Resize if larger than maxDimension
  const { width: w, height: h } = img
  const max = Math.max(w, h)
  const scale = max > maxDimension ? maxDimension / max : 1
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality))
  return blob
}

const Compress = () => {
  const [file, setFile] = useState(null)
  const [originalUrl, setOriginalUrl] = useState(null)
  const [compressedUrl, setCompressedUrl] = useState(null)
  const [originalSize, setOriginalSize] = useState(0)
  const [compressedSize, setCompressedSize] = useState(0)
  const [quality, setQuality] = useState(0.8)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadedUrl, setUploadedUrl] = useState(null)
  const [saveToDatabase, setSaveToDatabase] = useState(false)
  const inputRef = useRef(null)

  const onFileChange = (e) => {
    const f = e.target.files && e.target.files[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      alert('Please select an image file')
      return
    }
    setFile(f)
    setOriginalSize(f.size)
    setCompressedUrl(null)
    setCompressedSize(0)
    const url = URL.createObjectURL(f)
    setOriginalUrl(url)
  }

  const doCompress = async () => {
    if (!file) return
    setLoading(true)
    try {
      const blob = await compressImage(file, quality, 1920)
      setCompressedSize(blob.size)
      if (compressedUrl) {
        URL.revokeObjectURL(compressedUrl)
      }
      const url = URL.createObjectURL(blob)
      setCompressedUrl(url)
    } catch (err) {
      console.error(err)
      alert('Compression failed: ' + (err.message || err))
    } finally {
      setLoading(false)
    }
  }

  const downloadCompressed = () => {
    if (!compressedUrl) return
    const a = document.createElement('a')
    a.href = compressedUrl
    const name = file ? file.name.replace(/\.[^.]+$/, '') + '-compressed.jpg' : 'compressed.jpg'
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
  };

  const uploadImage = async () => {
    if (!compressedUrl) return

    setUploading(true)
    try {
      // Convert base64 to blob
      const response = await fetch(compressedUrl)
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

      const data = await uploadResponse.json()
      if (data.secure_url) {
        setUploadedUrl(data.secure_url)

        // Only save to database if user opted in
        if (saveToDatabase) {
          const imageData = {
            originalName: file.name,
            compressedUrl: data.secure_url,
            originalSize: originalSize,
            compressedSize: compressedSize,
            quality: quality,
            compressionRatio: ((originalSize - compressedSize) / originalSize) * 100
          }

          const saveResponse = await fetch('http://localhost:5000/api/images/add', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(imageData)
          })

          if (!saveResponse.ok) {
            throw new Error('Failed to save image details')
          }
          alert('Image uploaded and saved to database successfully!')
        } else {
          alert('Image uploaded successfully!')
        }
      }
    } catch (error) {
      console.error('Upload failed:', error)
      alert('Upload failed: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h2 className="text-3xl font-bold mb-4">Image Compressor</h2>
      <p className="text-gray-600 mb-6">Choose an image, pick a quality, compress on the client and download the result.</p>

      <div className="mb-6">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={onFileChange}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Quality: {(quality * 100).toFixed(0)}%
        </label>
        <input
          type="range"
          min={10}
          max={100}
          value={Math.round(quality * 100)}
          onChange={(e) => setQuality(Number(e.target.value) / 100)}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-lg font-semibold mb-3">Original</h4>
          {originalUrl ? (
            <div>
              <img
                src={originalUrl}
                alt="original"
                className="w-full rounded-lg border border-gray-200"
              />
              <div className="mt-2 text-sm text-gray-600">
                <strong>Size:</strong> {bytesToKb(originalSize)} KB
              </div>
            </div>
          ) : (
            <div className="text-gray-500">No image selected</div>
          )}
        </div>

        <div>
          <h4 className="text-lg font-semibold mb-3">Compressed</h4>
          {loading ? (
            <div className="text-gray-600">Compressing...</div>
          ) : compressedUrl ? (
            <div>
              <img
                src={compressedUrl}
                alt="compressed"
                className="w-full rounded-lg border border-gray-200"
              />
              <div className="mt-2 text-sm text-gray-600">
                <strong>Size:</strong> {bytesToKb(compressedSize)} KB
              </div>
              <div className="mt-1 text-sm text-gray-600">
                <strong>Reduction:</strong>{' '}
                {originalSize > 0 ? Math.round(((originalSize - compressedSize) / originalSize) * 100) : 0}%
              </div>
            </div>
          ) : (
            <div className="text-gray-500">No compressed image yet</div>
          )}
        </div>
      </div>

      <div className="mt-4 mb-2">
        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={saveToDatabase}
            onChange={(e) => setSaveToDatabase(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
          />
          <span className="text-sm text-gray-700">Save image details to database</span>
        </label>
      </div>

      <div className="mt-6 flex gap-3">
        <button
          onClick={doCompress}
          disabled={!file || loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Compress
        </button>
        <button
          onClick={downloadCompressed}
          disabled={!compressedUrl}
          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Download
        </button>
        <button
          onClick={uploadImage}
          disabled={!compressedUrl || uploading}
          className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploading ? 'Uploading...' : 'Get Share Link'}
        </button>
        <button
          onClick={() => {
            setFile(null)
            setOriginalUrl(null)
            setCompressedUrl(null)
            setOriginalSize(0)
            setCompressedSize(0)
            setUploadedUrl(null)
            setSaveToDatabase(false)
            if (inputRef.current) inputRef.current.value = null
          }}
          className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
        >
          Reset
        </button>
      </div>

      {uploadedUrl && (
        <div className="mt-4">
          <p className="text-sm text-gray-600">
            <strong>Share Link:</strong>{' '}
            <a
              href={uploadedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline break-all"
            >
              {uploadedUrl}
            </a>
          </p>
        </div>
      )}
    </div>
  )
}

export default Compress