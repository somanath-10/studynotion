import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import RenderSteps from './RenderSteps'
import { resetCourseState } from "../../../../../slices/courseSlice"

function AddCourse() {
  const dispatch = useDispatch()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    dispatch(resetCourseState())
    setReady(true)
  }, [dispatch])

  if (!ready) return null
  return (
    <div className="flex w-full items-start gap-x-6">
        <div className="flex flex-1 flex-col">
                <h1 className="mb-14 text-3xl font-medium text-richblack-5">Add Course</h1>
                <div className="flex-1">
                    <RenderSteps/>
                </div>
        </div>

            <div className="sticky top-10 hidden max-w-[400px] flex-1 rounded-md border-[1px] border-richblack-700 bg-richblack-800 p-6 xl:block">
                <p className="mb-8 text-lg text-richblack-5">⚡Course Upload Tips</p>
                <ul className="ml-5 list-item list-disc space-y-4 text-xs text-richblack-5">
                    <li>Set a price in rupees.</li>
                    <li>Standard size for the course thumbnail is 1024x576.</li>
                    <li>Use the course builder to add sections and video lectures.</li>
                    <li>Publish the course when it is ready to appear in the catalog.</li>
                </ul>
            </div>
    </div>
  )
}

export default AddCourse
