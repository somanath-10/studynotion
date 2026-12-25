import { useEffect, useState } from "react"
import ProgressBar from "@ramonak/react-progress-bar"
import { useSelector } from "react-redux"
import { Link } from "react-router-dom"
import { getUserEnrolledCourses } from "../../../services/operations/profileAPI"



export default function EnrolledCourses() {

  const { token } = useSelector((state) => state.auth)
  const [enrolledCourses, setEnrolledCourses] = useState(null)

  useEffect(() => {
    let cancelled = false
    getUserEnrolledCourses(token).then((data) => {
      if (!cancelled) setEnrolledCourses(data ?? false)
    })
    return () => { cancelled = true }
  }, [token])

   
  return (
    <>
      <h1 className="text-3xl text-richblack-50">Enrolled Courses</h1>
      {enrolledCourses === false ? (
        <p role="alert" className="mt-6 text-richblack-5">Could not load your enrolled courses.</p>
      ) : enrolledCourses === null ? (
        <div className="grid min-h-[calc(100vh-3.5rem)] place-items-center">
          <div className="spinner"></div>
        </div>  
      ) : !enrolledCourses.length ? (
        <p className="grid h-[10vh] w-full place-content-center text-richblack-5"> You have not enrolled in any course yet. </p>
      ) : (
        <div className="my-8 text-richblack-5">
          {/* Headings */}
          <div className="flex rounded-t-lg bg-richblack-500 ">
            <p className="w-[45%] px-5 py-3">Course Name</p>
            <p className="w-1/4 px-2 py-3">Duration</p>
            <p className="flex-1 px-2 py-3">Progress</p>
          </div>
          {/* Course Names */}
          {enrolledCourses.map((course, i, arr) => {
            const section = course.courseContent?.find((entry) => entry.subSection?.length)
            const first = section?.subSection[0]
            const action = course.progressPercentage === 100 ? "Review course" : "Open course"
            return <div className={`flex items-center border border-richblack-700 ${i === arr.length - 1 ? "rounded-b-lg" : ""}`} key={course._id}>
              <div className="flex w-[45%] items-center gap-4 px-3 py-3 sm:px-5">
                <img src={course.thumbnail} alt="" className="hidden h-14 w-14 rounded-lg object-cover sm:block" />
                <div className="flex min-w-0 max-w-xs flex-col gap-2">
                  {first ? <Link className="group self-start" aria-label={`${action}: ${course.courseName}`}
                    title={first.title} to={`/view-course/${course._id}/section/${section._id}/sub-section/${first._id}`}>
                    <span className="block font-semibold group-hover:underline">{course.courseName}</span>
                    <span className="mt-1 block text-sm font-semibold text-yellow-50">{action}</span>
                  </Link> : <p className="font-semibold">{course.courseName}</p>}
                  <p className="text-xs text-richblack-300">
                    {course.courseDescription.length > 50 ? `${course.courseDescription.slice(0, 50)}...` : course.courseDescription}  
                  </p>
                </div>
              </div>
              <div className="w-1/4 px-2 py-3">{course?.totalDuration}</div>
              <div className="flex w-1/5 flex-col gap-2 px-2 py-3">
                <p>Progress: {course.progressPercentage || 0}%</p>
                <ProgressBar completed={course.progressPercentage || 0} height="8px" isLabelVisible={false} />                {/* progressbar show how many percentange course is completed; */}
              </div>
            </div>
          })}
        </div>
      )}
    </>
  )
}
