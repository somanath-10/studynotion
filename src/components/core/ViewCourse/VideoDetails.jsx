import { useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Link, useParams } from "react-router-dom"
import { markLectureAsComplete } from "../../../services/operations/courseDetailsAPI"
import { updateCompletedLectures } from "../../../slices/viewCourseSlice"

export default function VideoDetails() {
  const { courseId, sectionId, subSectionId } = useParams()
  const { token } = useSelector((state) => state.auth)
  const { courseSectionData, completedLectures } = useSelector((state) => state.viewCourse)
  const dispatch = useDispatch()
  const lectures = courseSectionData.flatMap((section) =>
    section.subSection.map((lecture) => ({ ...lecture, sectionId: section._id })),
  )
  const index = lectures.findIndex((lecture) => lecture._id === subSectionId && lecture.sectionId === sectionId)
  if (index === -1) return <p className="text-richblack-5" role="alert">Lecture not found. Choose another lecture from the course menu.</p>

  function lecturePath(lecture) {
    return `/view-course/${courseId}/section/${lecture.sectionId}/sub-section/${lecture._id}`
  }

  async function markComplete() {
    if (await markLectureAsComplete({ courseId, subsectionId: subSectionId }, token)) {
      dispatch(updateCompletedLectures(subSectionId))
      return true
    }
    return false
  }

  return (
    <Lecture key={`${courseId}:${sectionId}:${subSectionId}`}
      lecture={lectures[index]} completed={completedLectures.includes(subSectionId)}
      markComplete={markComplete}
      previous={lectures[index - 1] && lecturePath(lectures[index - 1])}
      next={lectures[index + 1] && lecturePath(lectures[index + 1])} />
  )
}

function Lecture({ lecture, completed, markComplete, previous, next }) {
  const [saving, setSaving] = useState(false)
  const [ended, setEnded] = useState(false)
  async function finishLecture() {
    setSaving(true)
    try {
      await markComplete()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 text-richblack-5">
      <video src={lecture.videoUrl} controls playsInline preload="metadata" aria-label={lecture.title}
        onEnded={() => setEnded(true)} className="aspect-video w-full rounded-xl border border-richblack-600 bg-black" />
      <div className="flex flex-wrap items-center gap-3">
        {previous && <Link className="blackButton" to={previous}>Previous lecture</Link>}
        {next && <Link className="blackButton" to={next}>Next lecture</Link>}
        {completed ? <span className="text-caribbeangreen-100">Completed</span> : ended && (
          <button disabled={saving} type="button" className="yellowButton" onClick={finishLecture}>
            {saving ? "Saving…" : "Mark as complete"}
          </button>
        )}
      </div>
      <h1 className="text-2xl font-semibold">{lecture.title}</h1>
      <p className="text-richblack-100">{lecture.description}</p>
    </div>
  )
}
