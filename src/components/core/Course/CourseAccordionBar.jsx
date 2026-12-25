import { AiOutlineDown } from "react-icons/ai"
import CourseSubSectionAccordion from "./CourseSubSectionAccordion"

export default function CourseAccordionBar({ course, isActive, handleActive }) {
  const open = isActive.includes(course._id)
  return (
    <div className="border border-richblack-600 bg-richblack-700 text-richblack-5">
      <button type="button" aria-expanded={open} onClick={() => handleActive(course._id)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
        <span className="flex items-center gap-2"><AiOutlineDown className={open ? "rotate-180" : ""} />{course.sectionName}</span>
        <span className="text-sm text-yellow-25">{course.subSection.length} lectures</span>
      </button>
      {open && <div className="flex flex-col gap-2 bg-richblack-900 px-5 py-4">
        {course.subSection.map((subSec) => <CourseSubSectionAccordion subSec={subSec} key={subSec._id} />)}
      </div>}
    </div>
  )
}
