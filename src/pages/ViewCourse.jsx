import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Link, Outlet, useParams } from "react-router-dom"
import { getFullDetailsOfCourse } from "../services/operations/courseDetailsAPI"
import { setCompletedLectures, setCourseSectionData, setEntireCourseData, setTotalNoOfLectures } from "../slices/viewCourseSlice"
import VideoDetailsSidebar from "../components/core/ViewCourse/VideoDetailsSidebar"
import CourseReviewModal from "../components/core/ViewCourse/CourseReviewModal"

export default function ViewCourse() {
  const [reviewModal, setReviewModal] = useState(false)
  const [loaded, setLoaded] = useState(null)
  const { courseId } = useParams()
  const { token } = useSelector((state) => state.auth)
  const dispatch = useDispatch()

  useEffect(() => {
    let cancelled = false
    setReviewModal(false)
    getFullDetailsOfCourse(courseId, token).then((data) => {
      if (cancelled) return
      if (data?.courseDetails) {
        const sections = data.courseDetails.courseContent
        dispatch(setCourseSectionData(sections))
        dispatch(setEntireCourseData(data.courseDetails))
        dispatch(setCompletedLectures(data.completedVideos))
        dispatch(setTotalNoOfLectures(sections.reduce((count, section) => count + section.subSection.length, 0)))
      }
      setLoaded({ courseId, token, course: data?.courseDetails })
    })
    return () => { cancelled = true }
  }, [courseId, token, dispatch])

  if (loaded?.courseId !== courseId || loaded?.token !== token) {
    return <div className="spinner mx-auto mt-12" role="status" aria-label="Loading course" />
  }
  if (!loaded.course) {
    return <div className="mt-12 space-y-4 text-center text-richblack-5" role="alert">
      <p>Could not load this course. Check your enrollment and try again.</p>
      <Link className="text-yellow-25" to="/dashboard/enrolled-courses">Back to enrolled courses</Link>
    </div>
  }

  return (
    <>
      <div className="relative flex min-h-[calc(100vh-3.5rem)]">
        <VideoDetailsSidebar setReviewModal={setReviewModal} />
        <main className="mt-16 min-w-0 flex-1 px-4 pb-8 md:mt-6 md:px-6"><Outlet /></main>
      </div>
      {reviewModal && <CourseReviewModal setReviewModal={setReviewModal} />}
    </>
  )
}
