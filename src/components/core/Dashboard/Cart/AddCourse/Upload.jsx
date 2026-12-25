import { useEffect, useState } from "react"
import { useDropzone } from "react-dropzone"
import { toast } from "react-hot-toast"
import { FiUploadCloud } from "react-icons/fi"

const images = { "image/jpeg": [], "image/png": [], "image/webp": [], "image/gif": [] }

export default function Upload({ name, label, register, setValue, errors, video = false, viewData = null, editData = null }) {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const existing = viewData || editData

  useEffect(() => {
    register(name, { required: !viewData })
    setValue(name, existing)
  }, [name, register, setValue, existing, viewData])

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: video ? { "video/*": [] } : images,
    maxSize: 100 * 1024 * 1024,
    multiple: false,
    onDropAccepted: ([accepted]) => {
      setFile(accepted)
      setValue(name, accepted, { shouldValidate: true })
    },
    onDropRejected: () => toast.error(`Choose a supported ${video ? "video" : "image"} up to 100 MB`),
  })

  const preview = file ? previewUrl : existing
  return (
    <div className="flex flex-col space-y-2">
      <p className="text-sm text-richblack-5">{label}{!viewData && <sup className="text-pink-200"> *</sup>}</p>
      {preview && (video
        ? <video src={preview} controls playsInline preload="metadata" aria-label={label} className="aspect-video w-full rounded-md bg-black" />
        : <img src={preview} alt={label} className="max-h-72 w-full rounded-md object-cover" />)}
      {!viewData && (
        <div {...getRootProps({ className: `flex cursor-pointer flex-col items-center gap-3 rounded-md border-2 border-dotted border-richblack-500 p-6 text-richblack-200 ${isDragActive ? "bg-richblack-600" : "bg-richblack-700"}` })}>
          <input {...getInputProps({ "aria-label": label })} />
          <FiUploadCloud className="text-2xl text-yellow-50" />
          <p className="text-center text-sm">{preview ? "Drop another file or browse to replace it" : "Drag and drop a file here or browse"}</p>
        </div>
      )}
      {file && (
        <button type="button" className="self-start text-sm text-richblack-200 underline" onClick={() => {
          setFile(null)
          setPreviewUrl(null)
          setValue(name, existing, { shouldValidate: true })
        }}>Undo file selection</button>
      )}
      {errors[name] && <p className="text-xs text-pink-200">{label} is required</p>}
    </div>
  )
}
