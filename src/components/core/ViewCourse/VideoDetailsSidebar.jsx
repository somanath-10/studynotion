import { useState } from "react"
import { useSelector } from "react-redux"
import { Link, NavLink, useParams } from "react-router-dom"
import { AiOutlineDown } from "react-icons/ai"
import { IoMenu } from "react-icons/io5"

export default function VideoDetailsSidebar({ setReviewModal }) {
  const { courseId, sectionId } = useParams()
  const { courseSectionData, courseEntireData, totalNoOfLectures, completedLectures } = useSelector((state) => state.viewCourse)
  const [open, setOpen] = useState(false)
  const [expandedSection, setExpandedSection] = useState(null)
  const activeSection = expandedSection?.from === sectionId ? expandedSection.id : sectionId

  return (
    <>
      <button type="button" className="absolute left-4 top-4 flex items-center gap-2 text-richblack-5 md:hidden"
        aria-expanded={open} onClick={() => setOpen((value) => !value)}><IoMenu size={24} /> Course menu</button>
      <aside className={`${open ? "block" : "hidden"} absolute inset-y-0 left-0 z-40 w-[min(85%,340px)] overflow-y-auto border-r border-richblack-700 bg-richblack-800 text-richblack-5 md:static md:z-auto md:block md:w-64 lg:w-80`}>
        <div className="space-y-3 border-b border-richblack-700 p-4">
          <div className="flex items-center justify-between gap-2">
            <Link to="/dashboard/enrolled-courses" className="text-sm text-richblack-100 hover:text-yellow-50">Enrolled courses</Link>
            <button type="button" className="text-sm md:hidden" onClick={() => setOpen(false)}>Close</button>
          </div>
          <p className="font-semibold">{courseEntireData.courseName}</p>
          <p className="text-sm text-richblack-200">{completedLectures.length} of {totalNoOfLectures} lectures completed</p>
          <button type="button" className="yellowButton text-sm" onClick={() => setReviewModal(true)}>Add review</button>
        </div>
        {courseSectionData.map((section) => (
          <div key={section._id} className="border-b border-richblack-700">
            <button type="button" aria-expanded={activeSection === section._id}
              onClick={() => setExpandedSection({ from: sectionId, id: activeSection === section._id ? null : section._id })}
              className="flex w-full items-center justify-between gap-2 bg-richblack-700 px-4 py-3 text-left text-sm font-semibold">
              {section.sectionName}<AiOutlineDown className={activeSection === section._id ? "rotate-180" : ""} />
            </button>
            {activeSection === section._id && section.subSection.map((lecture) => (
              <NavLink key={lecture._id}
                to={`/view-course/${courseId}/section/${section._id}/sub-section/${lecture._id}`}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `flex gap-2 px-4 py-3 text-sm ${isActive ? "bg-yellow-200 text-richblack-900" : "hover:bg-richblack-700"}`}>
                {completedLectures.includes(lecture._id) && <span aria-label="Completed">✓</span>}
                {lecture.title}
              </NavLink>
            ))}
          </div>
        ))}
      </aside>
    </>
  )
}
