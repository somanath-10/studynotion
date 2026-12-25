import { useEffect, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { updateDisplayPicture } from "../../../../services/operations/SettingsAPI"

export default function ChangeProfilePicture() {
  const { token } = useSelector((state) => state.auth)
  const { user } = useSelector((state) => state.profile)
  const dispatch = useDispatch()
  const fileInput = useRef(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  async function upload() {
    setSaving(true)
    try {
      const data = new FormData()
      data.append("displayPicture", file)
      if (await dispatch(updateDisplayPicture(token, data))) {
        setFile(null)
        fileInput.current.value = ""
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-4 rounded-md border border-richblack-700 bg-richblack-800 p-6 text-richblack-5">
      <img src={file ? preview : user.image} alt="" className="aspect-square w-[78px] rounded-full object-cover" />
      <div className="space-y-2">
        <p>Change profile picture</p>
        <div className="flex flex-wrap gap-3">
          <input type="file" ref={fileInput} onChange={(event) => setFile(event.target.files[0] ?? null)}
            className="hidden" accept="image/png,image/gif,image/jpeg,image/webp" />
          <button type="button" disabled={saving} onClick={() => fileInput.current.click()} className="blackButton">Choose image</button>
          <button type="button" disabled={!file || saving} onClick={upload} className="yellowButton disabled:opacity-50">{saving ? "Uploading…" : "Upload"}</button>
        </div>
      </div>
    </div>
  )
}
