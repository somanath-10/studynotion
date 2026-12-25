import { useState } from "react"
import { useForm } from "react-hook-form"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import { editCourseDetails } from "../../../../../../services/operations/courseDetailsAPI"
import { resetCourseState, setStep } from "../../../../../../slices/courseSlice"

export default function PublishCourse() {
  const { token } = useSelector((state) => state.auth)
  const { course } = useSelector((state) => state.course)
  const { register, handleSubmit } = useForm({ defaultValues: { publish: course.status === "Published" || !course.status } })
  const [saving, setSaving] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  async function save({ publish }) {
    const status = publish ? "Published" : "Draft"
    if (status !== course.status) {
      setSaving(true)
      const result = await editCourseDetails({ courseId: course._id, status }, token)
      setSaving(false)
      if (!result) return
    }
    dispatch(resetCourseState())
    navigate("/dashboard/my-courses")
  }

  return (
    <form onSubmit={handleSubmit(save)} className="rounded-md border border-richblack-700 bg-richblack-800 p-6">
      <h2 className="text-2xl font-semibold text-richblack-5">Publish course</h2>
      <label className="my-6 flex items-center gap-2 text-richblack-100">
        <input type="checkbox" {...register("publish")} disabled={saving} />
        Show this course in the catalog
      </label>
      <div className="flex justify-end gap-4">
        <button type="button" className="blackButton" disabled={saving} onClick={() => dispatch(setStep(2))}>Back</button>
        <button type="submit" className="yellowButton" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  )
}
