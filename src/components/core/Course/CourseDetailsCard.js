import copy from "copy-to-clipboard"
import { toast } from "react-hot-toast"
import { BsFillCaretRightFill } from "react-icons/bs"
import { FaShareSquare } from "react-icons/fa"

export default function CourseDetailsCard({ course, purchaseActions }) {
  function share() {
    if (copy(window.location.href)) toast.success("Course link copied")
    else toast.error("Could not copy the course link")
  }

  return (
    <aside className="flex flex-col gap-4 rounded-md bg-richblack-700 p-4 text-richblack-5">
      <img src={course.thumbnail} alt={course.courseName} className="max-h-[300px] w-full rounded-xl object-cover" />
      <div className="space-y-4 px-2">
        <p className="text-3xl font-semibold">₹{course.price}</p>
        <div className="flex flex-col gap-3">{purchaseActions}</div>
        {course.instructions?.length > 0 && (
          <div>
            <h2 className="mb-2 text-xl font-semibold">This course includes</h2>
            <ul className="space-y-2 text-sm text-caribbeangreen-100">
              {course.instructions.map((item, index) => <li className="flex items-center gap-2" key={index}><BsFillCaretRightFill />{item}</li>)}
            </ul>
          </div>
        )}
        <button onClick={share} className="mx-auto flex items-center gap-2 py-3 text-yellow-100"><FaShareSquare /> Share</button>
      </div>
    </aside>
  )
}
